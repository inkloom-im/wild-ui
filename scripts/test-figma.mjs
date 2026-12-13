import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

test('built plugin exchanges optional colors and generates 32 editable components', async () => {
  const groups = [], vars = [], messages = [], components = [];
  const figma = {
    showUI() {},
    ui: { postMessage: data => messages.push(data) },
    viewport: { center: {x:0,y:0}, scrollAndZoomIntoView(nodes) { components.push(...nodes); } },
    variables: {
      getLocalVariableCollectionsAsync: async () => groups,
      getLocalVariablesAsync: async () => vars,
      setBoundVariableForPaint: (paint,property,v)=>({...paint,binding:v.name}),
      createVariableCollection(name) {
        groups.push({ name, id:'collection', defaultModeId:'main' });
        return groups[0];
      },
      createVariable(name, collection, resolvedType) {
        const v = { name, variableCollectionId:collection.id, resolvedType, valuesByMode:{},
          setValueForMode(mode,value) { this.valuesByMode[mode] = value; } };
        vars.push(v);
        return v;
      },
    },
    async loadFontAsync({family}) { if (family !== 'Inter') throw Error('Missing font'); },
    createComponent() {
      return { setBoundVariable(k,v){this[k]=v.name;},resize(w,h) { this.size = [w,h]; }, appendChild(text) { this.label = text; } };
    },
    createText: () => ({height:16}),
  };
  runInNewContext(readFileSync('figma/dist/code.js','utf8'), { figma, __html__:'' });
  await figma.ui.onmessage({ write:true, json:JSON.stringify({
    brand:{value:'#ffffff'},radius:{value:'6px'},shadow:{value:'2px'},font:{value:'mono'},paper:{value:'#faf0ed'},
  }) });
  assert.equal(messages[0].error,undefined);
  assert.equal(vars.length,5);
  vars.find(v => v.name === 'radius').setValueForMode('main',9);
  await figma.ui.onmessage({kit:true});
  assert.equal(messages[1].error,undefined);
  assert.equal(JSON.parse(messages[1].json).radius.value,'9px');
  assert.equal(components.length,32);
  assert.equal(components[28].fills[0].binding,'brand');
  assert.equal(components[31].name,'Wild UI / Metrics / Alert');
  assert.equal(components[17].fills[0].binding,'brand');
  assert.equal(components[23].name,'Wild UI / Metrics / Value');
  assert.equal(components[7].name,'Wild UI / Tab / Active');
  assert.equal(components[0].label.fontName.family,'Inter');
  assert.equal(components[0].label.fills[0].color.r,0);
  assert.equal(components[0].cornerRadius,9);
  assert.equal(components[0].topLeftRadius,'radius');
  assert.equal(components[0].fills[0].binding,'brand');
  assert.equal(components[1].fills[0].binding,undefined);
  assert.equal(components[4].fills[0].binding,'paper');
  assert.equal(JSON.parse(messages[1].json).paper.value,'#faf0ed');
  assert.equal(components[4].name,'Wild UI / Card');
});
