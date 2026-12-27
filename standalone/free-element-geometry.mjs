/** Shape-only page bleed. Text and semantic photos retain their existing
 * containment contract. Keep a useful portion of each shape on the page:
 * ellipses need a quarter of each axis to remain visible at the corners. */
export const shapeAxisBounds=(length,page,shape)=>{
 const size=Math.max(.001,length);
 const visible=shape==="circle"?Math.min(size/2,Math.max(5,size/4)):Math.min(size/2,5);
 return {min:visible-size,max:page-visible};
};
export const clampShapeAxis=(position,length,page,shape)=>{
 const {min,max}=shapeAxisBounds(length,page,shape);
 return Math.max(min,Math.min(max,position));
};
export const shapeSizeBounds=(ratio,locked,shape)=>{
 return {maxWidth:locked&&shape!=="line"?Math.min(210,297/Math.max(.05,ratio)):210,maxHeight:297};
};
