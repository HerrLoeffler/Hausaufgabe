"""Exclusive offline startup: claim address and existing directory leases before store writes."""
import fcntl
import os
from contextlib import contextmanager
from http.server import ThreadingHTTPServer

class PreviewStartError(RuntimeError):
    pass

def _directory(path):
    return os.open(path, os.O_RDONLY | getattr(os,'O_DIRECTORY',0) | getattr(os,'O_NOFOLLOW',0))

@contextmanager
def exclusive_preview_server(root, data_dir, port, handler):
    # Binding comes first. A busy address must not even create the data directory.
    try:
        server=ThreadingHTTPServer(('127.0.0.1',port),handler)
    except OSError as error:
        raise PreviewStartError('Lokale Adresse nicht verfügbar. Laufende Vorschauen und Daten bleiben unverändert.') from error
    root_fd=data_fd=legacy_fd=None
    try:
        # All new starters for this package coordinate creation under an existing directory.
        # No separate startup register is created. This short guard is released before serving.
        root_fd=_directory(root)
        fcntl.flock(root_fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        if data_dir.exists():
            data_fd=_directory(data_dir)
            fcntl.flock(data_fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        else:
            data_dir.mkdir(parents=True,exist_ok=False)
            data_fd=_directory(data_dir)
            fcntl.flock(data_fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        # Retain compatibility with an old running preview that holds only service.lock.
        # O_TRUNC is deliberately absent; even a rejected legacy lease preserves its bytes.
        legacy_fd=os.open(data_dir/'service.lock',os.O_RDWR|os.O_CREAT|getattr(os,'O_NOFOLLOW',0),0o600)
        fcntl.flock(legacy_fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        os.close(root_fd);root_fd=None
        yield server
    except BlockingIOError as error:
        raise PreviewStartError('Für diesen Datenbestand oder Startvorgang besteht bereits eine Sperre. Nichts wurde geleert; bestehenden Dienst weiterverwenden.') from error
    finally:
        for fd in [legacy_fd,data_fd,root_fd]:
            if fd is not None:os.close(fd)
        server.server_close()
