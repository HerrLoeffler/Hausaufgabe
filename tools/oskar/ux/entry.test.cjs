'use strict';
const test=require('node:test');
const fs=require('node:fs');
const focus=Function(fs.readFileSync(__dirname+'/entry.js','utf8')+';return focusOskar')();
function ok(v){if(!v)throw Error('Einstieg falsch')}
function scenario(override={}){
 const calls=[];let uid='A',raf=()=>{};
 const view=(name,hidden)=>({hidden,attrs:{},classList:{contains:()=>false},getAttribute(k){return this.attrs[k]},
  click(){calls.push(name)},focus(){calls.push('focus')},scrollIntoView(){calls.push('scroll')}});
 const elements={adminView:view('adminView',true),adminTopBtn:view('admin',false),adminTabOverview:view('tab',false),
  dashboardView:view('home',false),studentView:view('pupil',true),oskarTitle:view('title',false),adminPanelOverview:view('panel',false)};
 elements.adminTopBtn.click=()=>{calls.push('admin');elements.adminView.hidden=false};
 const doc={defaultView:{location:{origin:'https://gradecrew-staging-2026.web.app',search:'',...override},
  requestAnimationFrame:cb=>{raf=cb}},getElementById:name=>elements[name],body:view('body',false)};
 return {elements,calls,open:()=>focus(doc,()=>uid,'A',x=>x),change:()=>{uid='B'},finish:()=>raf()};
}
test('Direct admin click uses the existing overview and focuses Oskar',()=>{
 const s=scenario();ok(s.open());s.finish();ok(s.calls.join()==='admin,tab,focus,scroll');
});
test('Existing selected overview stays selected',()=>{
 const s=scenario();s.elements.adminTabOverview.attrs['aria-selected']='true';ok(s.open());s.finish();ok(s.calls.join()==='admin,focus,scroll');
});
test('Teacher, pupil, exam and production cannot invoke admin shortcut',()=>{
 const teacher=scenario(),pupil=scenario(),exam=scenario({search:'?test=1'}),prod=scenario({origin:'https://gradecrew.de'});
 teacher.elements.adminTopBtn.hidden=true;pupil.elements.studentView.hidden=false;
 for(const s of [teacher,pupil,exam,prod]){ok(!s.open());ok(!s.calls.length)}
});
test('Identity change before or after click cancels the rest of the shortcut',()=>{
 const x=scenario();x.change();ok(!x.open());ok(!x.calls.length);
 const s=scenario();ok(s.open());s.change();s.finish();ok(s.calls.join()==='admin,tab');
});
