import React, { MouseEvent, useEffect, useRef, useState } from "react";

type AwardBadgeType = "golden-kitty" | "product-of-the-day" | "product-of-the-month" | "product-of-the-week";
interface AwardBadgeProps { type: AwardBadgeType; place?: number; link?: string; label?: string }
const identity = "1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1";
const maxRotate = .25, minRotate = -.25, minScale = .97;
const colors = ["#f3e3ac", "#ddd", "#f1cfa6"];
const titles: Record<AwardBadgeType, string> = { "golden-kitty": "Golden Kitty Awards", "product-of-the-day": "Product of the Day", "product-of-the-month": "Product of the Month", "product-of-the-week": "Product of the Week" };
const stripeColors = ["hsl(358,100%,62%)", "hsl(30,100%,50%)", "hsl(60,100%,50%)", "hsl(96,100%,50%)", "hsl(233,85%,47%)", "hsl(271,85%,47%)", "hsl(300,20%,35%)", "transparent", "transparent", "white"];

/** Product Hunt badge, retaining the supplied 10-layer animated foil and pointer tilt. */
export function AwardBadge({ type, place, link, label }: AwardBadgeProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [firstOverlayPosition, setFirstOverlayPosition] = useState(0);
  const [matrix, setMatrix] = useState(identity);
  const [currentMatrix, setCurrentMatrix] = useState(identity);
  const [disableInOutOverlayAnimation, setDisableInOutOverlayAnimation] = useState(true);
  const [disableOverlayAnimation, setDisableOverlayAnimation] = useState(false);
  const [isTimeoutFinished, setIsTimeoutFinished] = useState(false);
  const dimensions = () => { const r = ref.current?.getBoundingClientRect(); return { left:r?.left||0, right:r?.right||0, top:r?.top||0, bottom:r?.bottom||0 }; };
  const getMatrix = (clientX:number,clientY:number) => {
    const {left,right,top,bottom}=dimensions(), xc=(left+right)/2, yc=(top+bottom)/2, w=Math.max(1,right-left), h=Math.max(1,bottom-top);
    const sx=1-(1-minScale)*Math.abs(xc-clientX)/Math.max(1,xc-left), sy=1-(1-minScale)*Math.abs(yc-clientY)/Math.max(1,yc-top), sz=1-(1-minScale)*(Math.abs(xc-clientX)+Math.abs(yc-clientY))/Math.max(1,xc-left+yc-top);
    const x1=.25*((yc-clientY)/Math.max(1,yc)-(xc-clientX)/Math.max(1,xc)), x2=maxRotate-(maxRotate-minRotate)*Math.abs(right-clientX)/w, y2=maxRotate-(maxRotate-minRotate)*(top-clientY)/(top-bottom), z0=-(maxRotate-(maxRotate-minRotate)*Math.abs(right-clientX)/w), z1=.2-(.8*(top-clientY)/(top-bottom));
    return `${sx}, 0, ${z0}, 0, ${x1}, ${sy}, ${z1}, 0, ${x2}, ${y2}, ${sz}, 0, 0, 0, 0, 1`;
  };
  const getOppositeMatrix = (_matrix:string,clientY:number,onEnter=false) => {
    const {top,bottom}=dimensions(), oppositeY=bottom-clientY+top, weakening=onEnter?.7:4, multiplier=onEnter?-1:1;
    return _matrix.split(", ").map((item,i)=>{
      if(i===2||i===4||i===8)return String(-parseFloat(item)*multiplier/weakening);
      if(i===0||i===5||i===10)return "1";
      if(i===6)return String(multiplier*(maxRotate-(maxRotate-minRotate)*(top-oppositeY)/(top-bottom))/weakening);
      if(i===9)return String((maxRotate-(maxRotate-minRotate)*(top-oppositeY)/(top-bottom))/weakening);
      return item;
    }).join(", ");
  };
  const later=(fn:()=>void,ms:number)=>{ timers.current.push(setTimeout(fn,ms)); };
  const onMouseEnter=(e:MouseEvent<HTMLAnchorElement>)=>{
    timers.current.forEach(clearTimeout);timers.current=[];setDisableOverlayAnimation(true);
    const {left,right,top,bottom}=dimensions(),xc=(left+right)/2,yc=(top+bottom)/2;
    setDisableInOutOverlayAnimation(false);later(()=>setDisableInOutOverlayAnimation(true),350);
    requestAnimationFrame(()=>requestAnimationFrame(()=>setFirstOverlayPosition((Math.abs(xc-e.clientX)+Math.abs(yc-e.clientY))/1.5)));
    const m=getMatrix(e.clientX,e.clientY);setMatrix(getOppositeMatrix(m,e.clientY,true));setIsTimeoutFinished(false);later(()=>setIsTimeoutFinished(true),200);
  };
  const onMouseMove=(e:MouseEvent<HTMLAnchorElement>)=>{
    const {left,right,top,bottom}=dimensions(),xc=(left+right)/2,yc=(top+bottom)/2;
    setFirstOverlayPosition((Math.abs(xc-e.clientX)+Math.abs(yc-e.clientY))/1.5);
    if(isTimeoutFinished)setCurrentMatrix(getMatrix(e.clientX,e.clientY));
  };
  const onMouseLeave=(e:MouseEvent<HTMLAnchorElement>)=>{
    setCurrentMatrix(getOppositeMatrix(matrix,e.clientY));later(()=>setCurrentMatrix(identity),200);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      setDisableInOutOverlayAnimation(false);later(()=>setFirstOverlayPosition(-firstOverlayPosition/4),150);later(()=>setFirstOverlayPosition(0),300);
      later(()=>{setDisableOverlayAnimation(false);setDisableInOutOverlayAnimation(true);},500);
    }));
  };
  useEffect(()=>{if(isTimeoutFinished)setMatrix(currentMatrix);},[currentMatrix,isTimeoutFinished]);
  useEffect(()=>()=>timers.current.forEach(clearTimeout),[]);
  const foil=Array.from({length:10},(_,i)=><g key={i} style={{transform:`rotate(${firstOverlayPosition+i*10}deg)`,transformOrigin:"center center",transition:!disableInOutOverlayAnimation?"transform 200ms ease-out":"none",animation:!disableOverlayAnimation?`awardOverlay${i+1} 5s infinite`:"none",willChange:"transform"}}><polygon points="0,0 260,54 260,0 0,54" fill={stripeColors[i]} filter="url(#awardBlur)" opacity=".5" /></g>);
  const badge=<div className="award-badge__tilt" style={{transform:`perspective(700px) matrix3d(${matrix})`}}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 54" className="award-badge__svg" role="img" aria-label={`${titles[type]}${place?` #${place}`:""}`}><defs><filter id="awardBlur"><feGaussianBlur in="SourceGraphic" stdDeviation="3" /></filter><mask id="awardMask"><rect width="260" height="54" fill="white" rx="10" /></mask></defs><rect width="260" height="54" rx="10" fill={colors[(place||2)-1]||colors[1]}/><rect x="4" y="4" width="252" height="46" rx="8" fill="transparent" stroke="#bbb"/><text fontFamily="Helvetica,Arial" fontSize="9" fontWeight="bold" fill="#666" x="53" y="20">{label ? "GOLPO SOLPO" : "PRODUCT HUNT"}</text><text fontFamily="Helvetica,Arial" fontSize={label ? "11" : "16"} fontWeight="bold" fill="#666" x="52" y="40">{label || `${titles[type]}${place?` #${place}`:""}`}</text>{label ? <text x="17" y="34" fill="#666" fontSize="25">✦</text> : <g transform="translate(8 9)" fill="#666"><path d="M14.96 9.08c.79-3-.19-5.89-.19-5.89S12.49 5.18 11.7 8.18c-.79 3 .19 5.89.19 5.89s2.25-1.99 3.07-4.99M10.46 11.06c.79 3-.19 5.89-.19 5.89S7.99 14.96 7.2 11.96c-.79-3-.19-5.89-.19-5.89s2.29 1.99 3.45 4.99M18 26.1c.98-.23 3.12-.6 5.33 0 3 .79 5.06 3.04 5.06 3.04s-2.89.98-5.89.19a13 13 0 0 1-1.43-.53c.57.79 1.13 1.43 2.29 1.92l-.86 2.06c-2.06-.86-2.93-2.14-3.68-3.26-.26-.38-.52-.72-.78-1.05-.26.29-.47.59-.69.9l-.1.15c-.78 1.11-1.64 2.35-3.63 3.19l-.86-2.06c1.16-.49 1.73-1.13 2.29-1.92-.45.23-.94.38-1.43.53-3 .79-5.89-.19-5.89-.19s1.99-2.29 4.99-3.08c2.21-.56 4.35-.19 5.32.04"/></g>}<g style={{mixBlendMode:"overlay"}} mask="url(#awardMask)">{foil}</g></svg></div>;
  return <a ref={ref} href={link||"#"} target={link?"_blank":undefined} rel={link?"noopener noreferrer":undefined} className="award-badge" onClick={!link?(e)=>e.preventDefault():undefined} onMouseEnter={onMouseEnter} onMouseMove={onMouseMove} onMouseLeave={onMouseLeave} aria-label={label||`${titles[type]}${place?` #${place}`:""}`}><style>{`.award-badge{display:block;width:min(260px,100%);height:auto;cursor:pointer}.award-badge__tilt{transform-origin:center;transition:transform 200ms ease-out}.award-badge__svg{display:block;width:100%;height:auto;overflow:visible}${Array.from({length:10},(_,i)=>`@keyframes awardOverlay${i+1}{0%{transform:rotate(${i*10}deg)}50%{transform:rotate(${(i+1)*10}deg)}100%{transform:rotate(${i*10}deg)}}`).join("")}@media(prefers-reduced-motion:reduce){.award-badge__tilt{transition:none!important}.award-badge__svg g[style*='animation']{animation:none!important}}`}</style>{badge}</a>;
}
export default AwardBadge;
