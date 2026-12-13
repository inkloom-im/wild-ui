import { importTokens, themeStyle } from '../src/theme-config';

// Create editable local components. Never replace existing collections or frames.
export async function createKit(api, tokens) {
  const theme = importTokens(tokens);
  const family = { system:'Inter', serif:'Noto Serif', mono:'Roboto Mono' }[theme.font];
  const fontName = { family, style:'Regular' };
  try { await api.loadFontAsync(fontName); }
  catch { fontName.family = 'Inter'; await api.loadFontAsync(fontName); }
  const center = api.viewport.center;
  const color = hex => {
    const [r,g,b] = hex.slice(1).match(/../g).map(x => parseInt(x,16)/255);
    return { r,g,b };
  };
  const paint = hex => [{ type:'SOLID',color:color(hex) }];
  const textColor = themeStyle(theme)['--rw-action-ink'] === '#fff' ? '#ffffff' : '#000000';
  const group=(await api.variables.getLocalVariableCollectionsAsync()).find(g=>g.name==='Wild UI');
  const bindings=new Map((await api.variables.getLocalVariablesAsync())
    .filter(v=>v.variableCollectionId===group?.id).map(v=>[v.name,v]));
  const components = [];
  let y = center.y;
  for (const [name,text,fill,ink,height] of [
    ['Button / Primary','Continue',theme.brand,textColor,44],
    ['Button / Outline','Cancel','#fffdf9','#191816',44],
    ['Input','Search models','#e7e1d3','#191816',44],
    ['Badge','Online','#136244','#ffffff',32],
    ['Card','Model directory','#faf7f0','#191816',96],
    ['Alert / Error','Check your input','#faf7f0','#a52c1e',56],
    ['Button / Disabled','Unavailable','#e7e1d3','#625b50',44],
    ['Tab / Active','Overview',theme.brand,textColor,40],
    ['Table / Heading','Model · Region · Requests','#e7e1d3','#191816',40],
    ['Mobile / Action','Create',theme.brand,textColor,52],
    ['Agent / Node','Review request','#faf7f0','#191816',72],
    ['Workspace / Panel','Documents','#e7e1d3','#191816',88],
    ['Button / Compact','Save',theme.brand,textColor,36],
    ['Button / Spacious','Send',theme.brand,textColor,52],
    ['TagInput','Atlas  ×','#e7e1d3','#191816',44],
    ['TreeSelect','Models  ›  Atlas','#faf7f0','#191816',44],
    ['DateTimePicker','2026-12-13    09:30','#e7e1d3','#191816',44],
    ['SplitButton','Run                     ▾',theme.brand,textColor,44],
    ['MatrixGrid / Header','Model         ↑       Quota','#e7e1d3','#191816',70],
    ['MatrixGrid / Cell','Atlas                        64','#faf7f0','#191816',48],
    ['Chat / Message','Ready for review','#faf7f0','#191816',88],
    ['Chat / Composer','Ask Atlas…','#e7e1d3','#191816',96],
    ['Editor / Tab','app.ts     ×','#faf7f0','#191816',44],
    ['Metrics / Value','Health     99.8%','#faf7f0','#191816',72],
    ['Filters / Group','AND     Calls > 1,000','#e7e1d3','#191816',48],
    ['Filters / Summary','Last 7 days    ×','#faf7f0','#191816',40],
    ['MatrixGrid / Conflict','Updated remotely','#faf7f0','#a52c1e',64],
    ['Chat / Usage','268 tokens    340 ms','#e7e1d3','#191816',44],
    ['Run / Approval','Approve change?',theme.brand,textColor,56],
    ['Run / Timeline','03    Completed','#faf7f0','#136244',52],
    ['Editor / History','V3     Review changes','#faf7f0','#191816',48],
    ['Metrics / Alert','Threshold exceeded','#faf7f0','#a52c1e',56],
  ]) {
    const component = api.createComponent();
    component.name = 'Wild UI / '+name;
    component.resize(240,height);
    component.x = center.x-120;
    component.y = y;
    component.cornerRadius = theme.radius;
    const key=['Button / Primary','Tab / Active','Mobile / Action','Button / Compact','Button / Spacious','SplitButton','Run / Approval'].includes(name)?'brand':
      fill==='#faf7f0'?'paper':fill==='#e7e1d3'?'surface':null;
    const [face]=paint(theme[key]??fill);
    component.fills = bindings.has(key) && api.variables.setBoundVariableForPaint ?
      [api.variables.setBoundVariableForPaint(face,'color',bindings.get(key))] : [face];
    if(bindings.has('radius') && component.setBoundVariable){
      for(const corner of ['topLeftRadius','topRightRadius','bottomLeftRadius','bottomRightRadius'])
        component.setBoundVariable(corner,bindings.get('radius'));
    }
    component.strokes = paint('#191816');
    component.effects = theme.shadow ? [{ type:'DROP_SHADOW', blendMode:'NORMAL', visible:true,
      color:{ ...color('#191816'), a:1 }, offset:{x:theme.shadow,y:theme.shadow},radius:0 }] : [];
    const label = api.createText();
    label.fontName = fontName;
    label.characters = text;
    label.fontSize = 14;
    label.fills = paint(ink);
    component.appendChild(label);
    label.x = 16;
    label.y = (height-label.height)/2;
    components.push(component);
    y += height+18;
  }
  api.viewport.scrollAndZoomIntoView(components);
  return components;
}
