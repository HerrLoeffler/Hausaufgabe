import {reviewTypeFields} from './wilma-task-contract.mjs';
// Only fields that affect the review; server and rendered task must agree.
const fields=['type','text','points','manualReview','reviewCriteria','acceptedAnswers','imageDataUrl','imageUrl','imageGeneration','imageSha256','audioOnly','audioDataUrl','audioUrl','audioPresentation','audioAnswerMode','audioScript','audioStoragePath','media','listeningText','audioIntent','mediaIntent','imageAlt','imageRole','reviewMediaBinding','reviewMediaUnavailable'];
const sorted=value=>Array.isArray(value)?value.map(sorted):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,sorted(value[key])])):value;
export function questionSnapshot(question){return JSON.stringify(sorted(Object.fromEntries([...fields,...(reviewTypeFields[question.type]||[])].filter(key=>question[key]!==undefined).map(key=>[key,question[key]]))));}
export function reviewMediaContext(question){
 const transcript=[question.listeningText,question.audioScript,question.audioIntent?.script,question.media?.audio?.script].find(s=>typeof s==='string'&&s.trim())||'';
 const hasAudio=!!(question.audioOnly||question.audioDataUrl||question.audioUrl||question.audioStoragePath||question.audioPresentation||question.audioScript||question.audioIntent?.script||question.audioAnswerMode&&!['single','multi','dropdown','matching','ordering','grouping'].includes(question.type));
 const candidate=question.reviewResolvedImage||question.imageDataUrl||question.imageUrl||question.media?.image?.dataUrl||question.media?.image?.url||'';
 const decorative=['decorative','illustration'].includes(question.imageRole);
 const image=!decorative&&typeof candidate==='string'&&(/^(data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*)$/.test(candidate)||/^https:\/\//.test(candidate))?candidate:null;
 const missingImage=!decorative&&!!(candidate||Object.keys(question.reviewMediaBinding||{}).some(k=>k.endsWith('imageDataUrl')))&&!image;
 const missingAudio=hasAudio&&!transcript;
 return {image,displayImage:image?.startsWith('data:image/')?image:null,imageDisplayNotice:image&&!image.startsWith('data:image/')?'Originalbild: sichere Vorschau derzeit nicht verfügbar.':'',decorative,transcript,audioContext:hasAudio,missingReason:missingImage?'Das benötigte Originalbild ist nicht verfügbar. Originalmaterial wiederherstellen und Status aktualisieren.':missingAudio?'Zum Hörmaterial fehlt der ursprüngliche Hörtext. Originalkontext prüfen.':''};
}
export function requiresOriginalMedia(question){return !!reviewMediaContext(question).missingReason;}
