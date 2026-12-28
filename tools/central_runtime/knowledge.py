"""Read model for the exact text revisions in one workspace or assignment.

Index vocabulary once, including internal fragments of German compounds. A
posting is an unsigned row number. Rows stay ordered by revision and item ID
so the previous tie-breaker, clipping and excerpt deduplication are preserved.
No external index, credentials or extra copy on disk.
"""
from array import array
from functools import lru_cache
import re
import threading

WORDS = re.compile(r'[\w-]+')

class KnowledgeIndex:
    def __init__(self, rows, key):
        self.key = key
        self.rows = rows
        self.titles = {}
        self.words = {}
        self.fragments = {}
        self.search = lru_cache(maxsize=64)(self._results)
        for i, row in enumerate(rows):
            self._add(self.titles, row[3], i)
            self._add(self.words, row[4], i)

    def _add(self, index, text, i):
        for word in set(WORDS.findall(text.lower())):
            posting = index.get(word)
            if posting is None:
                index[word] = posting = array('I')
                for fragment in {word[j:j+3] for j in range(len(word)-2)}:
                    self.fragments.setdefault(fragment, []).append(word)
            posting.append(i)

    def _hits(self, index, word):
        if len(word) < 3:
            candidates = index
        else:
            candidates = min((self.fragments.get(word[j:j+3], ()) for j in range(len(word)-2)), key=len)
        return {i for term in candidates if word in term for i in index.get(term, ())}

    def _results(self, words, limit):
        score = {}
        for word in words:
            for index, value in ((self.titles, 2), (self.words, 1)):
                for i in self._hits(index, word):
                    score[i] = score.get(i, 0) + value
        seen = set()
        result = []
        for i in sorted(score, key=lambda x: (-score[x], x)):
            rev, thread, ident, title, text, clipped = self.rows[i]
            lower = text.lower()
            pos = min((p for p in (lower.find(w) for w in words) if p >= 0), default=0)
            start = max(0, pos - 300)
            excerpt = text[start:start+3000]
            if excerpt in seen:
                continue
            seen.add(excerpt)
            result.append(dict(revision=rev, threadId=thread, itemId=ident, title=title,
                               excerpt=excerpt, truncated=bool(clipped) or len(text)>3000))
            if len(result) >= limit:
                break
        return result

    def find(self, query, limit):
        words = tuple(WORDS.findall(query.lower())[:8])
        return [r.copy() for r in self.search(words, limit)]

def snapshot(store, revisions, replace=False):
    key = tuple(sorted(set(revisions)))
    with store.lock:
        if not hasattr(store, '_index_lock'):
            store._index_lock = threading.Lock()
    with store._index_lock:
        current = getattr(store, '_index', None)
        if current and current.key == key:
            return current
        previous = getattr(store,'_older_index',None)
        if previous and previous.key == key and not replace:
            return previous
        with store.lock:
            epoch = getattr(store, '_epoch', 0)
            rows = []
            for off in range(0, len(key), 500):
                batch = key[off:off+500]
                sql = 'SELECT revision,thread_id,item_id,title,body,truncated FROM knowledge WHERE revision IN ('+','.join('?'*len(batch))+') ORDER BY revision,item_id'
                rows.extend(store.db.execute(sql, batch))
        index = KnowledgeIndex(rows, key)
        with store.lock:
            if epoch == getattr(store, '_epoch', 0):
                if replace or current is None:
                    store._index = index
                else:
                    store._older_index = index
        return index
