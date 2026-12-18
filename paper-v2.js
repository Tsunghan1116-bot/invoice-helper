function renderInvoicePaper(data) {
  if(!data.invoiceDate) return '<div class="invoice-paper invoice-template vector-paper" style="padding:48px;text-align:center">開立日期待填，請先選擇日期。</div>';
  const amounts=invoiceAmounts(data.activeRows,data.taxRate);
  const tri = data.invoiceType === "triplicate";
  const rows = data.activeRows;
  const capacity = tri ? 5 : 7;
  const count = Math.max(capacity, rows.length);
  const pending = rows.some(r => r.priceType === "pending");
  const taxes = new Set(rows.map(r => r.taxType));
  const date = getRocDateParts(data.invoiceDate);
  const month = n => n <= 10 ? "一二三四五六七八九十"[n-1] : n === 11 ? "十一" : "十二";
  const year = String(date.periodYear).replace(/\d/g, n => "〇一二三四五六七八九"[n]);
  const ink = "#164e98";
  const parts = [];
  const measure = document.createElement("canvas").getContext("2d");
  const face = "BiauKai, DFKai-SB, Kaiti TC, Songti TC, PMingLiU, serif";
  function label(x,y,value,size=18,anchor="middle",width=0,color="#323738",weight=500) {
    if (value === "" || value == null) return;
    const font = color === ink ? "Arial, PingFang TC, sans-serif" : face;
    measure.font = weight+" "+size+"px "+font;
    const fit = width && measure.measureText(value).width > width ?
      ' textLength="'+width+'" lengthAdjust="spacingAndGlyphs"' : "";
    parts.push(`<text x="${x}" y="${y+size*.35}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${fit}>${escapeHtml(String(value))}</text>`);
  }
  function spread(x,end,y,str,size=18) {
    [...str].forEach((ch,i)=>label(x+i*(end-x)/(str.length-1),y,ch,size));
  }
  function line(x,y,u,v,w=1) {
    parts.push(`<path d="M${x} ${y}L${u} ${v}" stroke="#404544" stroke-width="${w}" />`);
  }
  const left=34, right=866, split=607;
  const top=tri?163:132, first=top+31, step=tri?35:33;
  const bottom=first+count*step, end=bottom+(tri?151:108);
  const [name,qty,unit] = tri?[263,351,443]:[251,344,438];
  const horizontal=(y,w=1)=>line(left,y,split,y,w);

  label(left,36,data.invoiceNo.toUpperCase(),21,"start",196,ink);
  spread(292,526,32,"統一發票",27);
  label(608,33,"（"+invoiceTypeLabel(data.invoiceType)+"）",21);
  label(450,64,year+"年 "+month(date.periodStart)+"、"+month(date.periodEnd)+"月份",19);
  label(right,32,"草稿・非正式發票",15,"end",165,"#775847");
  spread(40,112,91,"買受人：");
  if (tri) {
    label(130,91,data.buyerName,20,"start",726,ink);
    spread(40,112,120,"統一編號：",17);
    for(let i=0;i<=8;i++){
      const x=131+33*i;
      line(x,105,x,135);
      if(i<8) label(x+16.5,120,data.buyerTaxId[i],21,"middle",27,ink);
    }
    line(131,105,395,105); line(131,135,395,135);
  }
  const dy=tri?120:91;
  spread(423,501,dy,"中華民國");
  [date.rocYear,date.month,date.day].forEach((n,i)=>{
    label(542+i*87,dy,n,20,"middle",49,ink);
    label(573+i*87,dy,"年月日"[i]);
  });
  spread(40,112,top-15,"地址：",17);
  if(tri && data.buyerAddress) label(130,top-15,data.buyerAddress,18,"start",726,ink);
  else ["縣市","鄉鎮市區","路街","段","巷","弄","號","樓","室"].forEach((s,i)=>label(209+i*79,top-15,s,13,"middle",70,"#737876"));

  parts.push(`<rect x="34" y="${top}" width="832" height="${end-top}" fill="none" stroke="#353a39" stroke-width="2"/>`);
  line(split,top,split,end,1.7);
  line(left,first,right,first,1.6);
  for(const x of [name,qty,unit]) line(x,top,x,x===unit?bottom+(tri?111:34):bottom,1.3);
  spread(68,name-32,top+15,"品名");
  spread(name+20,qty-20,top+15,"數量");
  spread(qty+20,unit-20,top+15,"單價");
  spread(unit+23,split-23,top+15,"金額");
  spread(split+48,right-48,top+15,"備註");
  for(let i=1;i<=count;i++) horizontal(first+i*step,i===count?1.7:1);
  rows.forEach((r,i)=>{
    const amount=amounts[i];
    const sum=tri?amount.untaxed:amount.taxed;
    const price=Math.round(sum/r.qty*100)/100;
    const approx=Math.abs(price*r.qty-sum)>.005;
    const y=first+(i+.5)*step;
    label(left+9,y,r.name,19,"start",name-left-17,ink);
    label((name+qty)/2,y,r.qty.toLocaleString("zh-TW",{maximumFractionDigits:6}),19,"middle",qty-name-9,ink);
    label(unit-7,y,r.priceType==="pending"?"待確認":(approx?"約 ":"")+price.toLocaleString("zh-TW"),19,"end",unit-qty-12,ink);
    label(split-9,y,r.priceType==="pending"?"待確認":formatPlain(sum),20,"end",split-unit-16,ink);
  });
  if(rows.length && !pending && rows.length<count){
    const y=first+rows.length*step;
    const cx=(unit+split)/2, cy=(y+bottom)/2;
    line(unit+2,bottom-1,split-2,y+1,1.2);
    line(cx-6,cy-8,cx+6,cy+8,1.3);
  }
  const noteBottom=first+step*2, sealTop=noteBottom+step;
  line(split,noteBottom,right,noteBottom);
  line(split,sealTop,right,sealTop,1.4);
  label(736,noteBottom+step/2,"營業人蓋用統一發票專用章",17);
  const memo=[...data.memo];
  const chunk=Math.max(17,Math.ceil(memo.length/3));
  for(let j=0;j<3;j++) label(616,first+12+21*j,memo.slice(j*chunk,(j+1)*chunk).join(""),15,"start",240,ink);
  const stampY=(sealTop+end)/2;
  const value=n=>pending?"待確認":rows.length?formatPlain(n):"";
  const totalY=bottom+(tri?111:34);
  if(tri){
    spread(70,407,bottom+17,"銷售額合計");
    label(598,bottom+17,value(data.totals.subtotal),20,"end",148,ink);
    horizontal(bottom+34);
    spread(56,184,bottom+56,"營業稅");
    line(207,bottom+55,unit,bottom+55);
    horizontal(bottom+78);
  }
  const checkY=tri?bottom+34:end-34;
  if(!tri){horizontal(checkY);spread(55,155,checkY+17,"課稅別");}
  ["應稅","零稅率","免稅"].forEach((s,i)=>{
    const x=tri?207+i*79:179+i*143;
    line(x,checkY,x,tri?bottom+78:end);
    label(x+39,checkY+(tri?11:17),s,16);
    if(!tri) line(x+78,checkY,x+78,end);
    if(taxes.has(["taxable","zero","exempt"][i])) label(x+(tri?39:110),checkY+(tri?32:17),"✓",19,"middle",26,ink);
  });
  if(tri) label(598,bottom+56,value(data.totals.taxTotal),20,"end",148,ink);
  spread(85,386,totalY-17,"總計");
  label(598,totalY-17,value(data.totals.total),21,"end",148,ink,600);
  horizontal(totalY,1.4);
  label(78,totalY+11,"總計新臺幣",14);
  label(78,totalY+28,"（中文大寫）",13);
  const digits=String(data.totals.total).padStart(9," ");
  if(rows.length && !pending && !/^ *\d{1,9}$/.test(digits)){
    label(363,totalY+20,toChineseMoney(data.totals.total),18,"middle",455,ink);
  }else [..."億仟佰拾萬仟佰拾元"].forEach((s,i)=>{
    label(170+i*53,totalY+20,s,18);
    if(rows.length && !pending && digits[i]!==" ") label(145+i*53,totalY+20,"零壹貳參肆伍陸柒捌玖"[digits[i]],21,"middle",24,ink);
  });
  const alerts=[];
  if(rows.length>capacity) alerts.push("超出票面 "+capacity+" 列，請分張核對");
  if(pending) alerts.push("價格類型待確認");
  if(taxes.size>1) alerts.push("混合稅別，請分開核對");
  label(left,end+19,alerts.join("；") || "※ 請核對課稅別與金額。單價前「約」表示折算近似值。",14,"start",645,alerts.length?"#984420":"#484b49");
  label(right,end+19,"第一聯　存根聯",16,"end");
  return `<div class="invoice-paper invoice-template vector-paper" aria-label="${invoiceTypeLabel(data.invoiceType)}草稿">
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="${end+38}" viewBox="0 0 900 ${end+38}" style="display:block;max-width:none">${parts.join("")}</svg>
    <div class="invoice-stamp-reminder" style="position:absolute;left:71.7778%;top:${100*(stampY-68)/(end+38)}%;margin:0">發票章</div>
  </div>`;
}
updateTotals();
