'use strict';
function cleanBillingProfile(value){
 const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const exact=(v,allowed)=>object(v)&&Object.keys(v).every(k=>allowed.includes(k));
 function text(v,min,max){if(typeof v!=='string'||/[\u0000-\u001f\u007f]/.test(v))throw new TypeError('Ungültige Rechnungsdaten.');const clean=v.trim();if(clean.length<min||clean.length>max)throw new TypeError('Ungültige Rechnungsdaten.');return clean;}
 if(!exact(value,['recipientName','email','address'])||!exact(value.address,['line1','line2','postalCode','city','country']))throw new TypeError('Ungültige Rechnungsdaten.');
 const recipientName=text(value.recipientName,2,200),email=text(value.email,3,254).toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||value.address.country!=='DE')throw new TypeError('Im ersten Rechnungstest sind nur deutsche Rechnungsadressen vorgesehen.');
 const postalCode=text(value.address.postalCode,5,5);if(!/^\d{5}$/.test(postalCode))throw new TypeError('Gültige deutsche Postleitzahl erforderlich.');
 return{recipientName,email,address:{line1:text(value.address.line1,2,200),line2:text(value.address.line2??'',0,200),postalCode,city:text(value.address.city,2,100),country:'DE'}};
}
module.exports={cleanBillingProfile};
