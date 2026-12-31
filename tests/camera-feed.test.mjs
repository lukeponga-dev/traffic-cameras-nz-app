import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cameraImageUrl, parseCameraFeed } from '../src/lib/camera-feed.ts';
const fixture = { id: 1, name: 'Test camera', region: { name: 'Waikato' }, latitude: -37.7, longitude: 175.2, direction: 'North', imageUrl: '/camera/1.jpg', offline: false, underMaintenance: false };
test('normalises and restricts NZTA image URLs', () => {
  assert.equal(cameraImageUrl('/camera/1.jpg'), 'https://trafficnz.info/camera/1.jpg');
  assert.equal(cameraImageUrl('/Cctv/1.jpg'), null);
  assert.equal(cameraImageUrl('https://evil.test/camera/1.jpg'), null);
  assert.equal(cameraImageUrl('https://trafficnz.info.evil.test/camera/1.jpg'), null);
});
test('handles current provider schema and deduplicates IDs', () => {
  const cameras = parseCameraFeed({ response: { camera: [fixture, fixture, {...fixture,id:2,offline:true}, {...fixture,id:3,imageUrl:'bad'}] } });
  assert.equal(cameras.length, 3);
  assert.equal(cameras[0].region,'Waikato');
  assert.equal(cameras[1].status,'Under Maintenance');
  assert.equal(cameras[2].status,'Unavailable');
  assert.equal(cameras[2].imageUrl,'');
});
test('rejects invalid and empty feed', () => {
  assert.throws(()=>parseCameraFeed({response:{camera:[]}}));
  assert.throws(()=>parseCameraFeed({}));
});
test('verified fallback snapshot conforms to the current feed schema', () => {
  const data=JSON.parse(fs.readFileSync(new URL('../src/lib/camera-snapshot.json',import.meta.url),'utf8'));
  const cams=parseCameraFeed(data);
  assert.equal(cams.length,313);
  assert.ok(cams.every(c=>c.imageUrl.startsWith('https://trafficnz.info/camera/')));
});
