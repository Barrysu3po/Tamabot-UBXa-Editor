#!/usr/bin/env node
'use strict';
// Compare device state captures offline; this tool does not open MIDI ports.
const fs = require('node:fs');
const [a, b] = process.argv.slice(2);
if (!a || !b || process.argv.length !== 4) {
  console.error('Uso: node scripts/compare-state.cjs antes.syx despues.syx');
  process.exit(2);
}
const prefix = [0xf0,0,0x20,0x32,0,1,0x3a,0x7f,0x74,7];
const allowed = new Set(['Upper Patch','Lower Patch','Current Program','Globals']);
function parse(path) {
  const bytes = fs.readFileSync(path), frames = []; let frame = null;
  for (const byte of bytes) {
    if (byte === 0xf0) { if (frame) throw Error('trama interrumpida'); frame = [byte]; }
    else { if (!frame) throw Error('datos fuera de trama'); frame.push(byte); }
    if (byte === 0xf7) { frames.push(frame); frame = null; }
  }
  if (frame || frames.length < 3) throw Error('volcado incompleto');
  const header = frames[0], eof = frames.at(-1);
  if (header.length !== 40 || !prefix.every((v,i)=>header[i]===v) || header[10]!==1 ||
      header.slice(12,16).join(',') !== '66,73,78,32' || header.at(-1)!==0xf7 ||
      eof.length!==6 || eof[1]!==0x7e || eof[3]!==0x7b || eof[5]!==0xf7)
    throw Error('cabecera o fin no válidos');
  const name = Buffer.from(header.slice(20,36)).toString('ascii').trimEnd();
  if (!allowed.has(name)) throw Error('tipo de volcado no admitido');
  const len=header[16]+128*header[17]+16384*header[18]+2097152*header[19];
  if (len<1 || len>16384) throw Error('tamaño no válido');
  const version=header.slice(36,39).join('.'), out=[];
  for (const [index,p] of frames.slice(1,-1).entries()) {
    if (p.length<15 || !prefix.every((v,i)=>p[i]===v) || p[10]!==2 || p[11] !== (index & 127) ||
        p.at(-1)!==0xf7 || p.slice(1,-1).some(v=>v>127)) throw Error('paquete no válido');
    const body=p.slice(13,-2);
    if (body.length !== p[12]+1 || p.slice(11,-2).reduce((x,y)=>x^y,0)!==p.at(-2)) throw Error('checksum o tamaño inválido');
    for (let i=0;i<body.length;) {
      const mask=body[i++], count=Math.min(7,body.length-i);
      if (!count) throw Error('grupo de datos vacío');
      for(let j=0;j<count;j++) out.push(body[i++] | (((mask>>j)&1)<<7));
    }
  }
  if (out.length<len || out.slice(len).some(v=>v!==0)) throw Error('longitud incoherente');
  return {name,version,data:out.slice(0,len)};
}
try {
  const x=parse(a),y=parse(b);
  if(x.name!==y.name || x.version!==y.version || x.data.length!==y.data.length) throw Error('tipos, versiones o tamaños distintos');
  const differences=[];
  for(let i=0;i<x.data.length;i++) if(x.data[i]!==y.data[i]) differences.push({offset:i,before:x.data[i],after:y.data[i]});
  console.log(JSON.stringify({type:x.name,firmware:x.version,bytes:x.data.length,differences},null,2));
} catch(e) {console.error('No se pudo comparar: '+e.message);process.exit(1)}
