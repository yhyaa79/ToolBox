// Touch selection supplements the numeric controls, which remain available for keyboard users.
export function enhanceCropForm(form) {
  const fileInput=form.querySelector('input[type=file]');
  const editor=document.createElement('div'); editor.className='crop-editor';editor.hidden=true;
  const hint=document.createElement('p');hint.textContent='انگشتتان را روی عکس بکشید و قسمت دلخواه را انتخاب کنید. برای برش دقیق‌تر، تنظیمات بیشتر را باز کنید.';
  const stage=document.createElement('div');stage.className='crop-stage';
  const image=document.createElement('img');image.alt='انتخاب محدودهٔ برش';image.draggable=false;
  const selection=document.createElement('div');selection.className='crop-selection';
  const reset=document.createElement('button');reset.type='button';reset.className='btn';reset.textContent='انتخاب کل عکس';
  stage.append(image,selection);editor.append(hint,stage,reset);fileInput.closest('.form-row').after(editor);
  let url, start, dimensions;
  const setRect=(x,y,w,h)=>{
    const values={x,y,width:w,height:h};
    for(const [name,value] of Object.entries(values)) form.elements[name].value=value;
    selection.style.cssText=`left:${100*x/dimensions.w}%;top:${100*y/dimensions.h}%;width:${100*w/dimensions.w}%;height:${100*h/dimensions.h}%`;
    form.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const full=()=>{if(dimensions)setRect(0,0,dimensions.w,dimensions.h);};reset.addEventListener('click',full);
  let revision=0;
  fileInput.addEventListener('change',()=>{
    revision++; const current=revision; dimensions=null;editor.hidden=true;form.classList.remove("has-crop-editor");
    if(url)URL.revokeObjectURL(url);
    const file=fileInput.files[0];if(!file)return;
    url=URL.createObjectURL(file);
    image.onload=()=>{if(current!==revision)return;dimensions={w:image.naturalWidth,h:image.naturalHeight};editor.hidden=false;stage.style.width=`min(100%, ${480*dimensions.w/dimensions.h}px)`;form.classList.add('has-crop-editor');full();};
    image.src=url;
  });
  const point=e=>{const r=stage.getBoundingClientRect();return {x:Math.max(0,Math.min(dimensions.w-1,Math.round((e.clientX-r.left)/r.width*dimensions.w))),y:Math.max(0,Math.min(dimensions.h-1,Math.round((e.clientY-r.top)/r.height*dimensions.h)))};};
  stage.addEventListener('pointerdown',e=>{if(!dimensions||fileInput.disabled)return;e.preventDefault();start=point(e);stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{if(!start||!dimensions)return;const end=point(e);setRect(Math.min(start.x,end.x),Math.min(start.y,end.y),Math.max(1,Math.abs(end.x-start.x)),Math.max(1,Math.abs(end.y-start.y)));});
  stage.addEventListener('pointerup',()=>{start=null;});stage.addEventListener('pointercancel',()=>{start=null;});
}
