/** Location-neutral editorial artwork. Decorative geometry is not report data. */
export function MarketIllustration(){
 return <g aria-label="Ilustração genérica de arquitetura e análise de mercado; sem dados do relatório" data-modelo01-market-illustration="true">
  <rect x="778" y="122" width="334" height="439" fill="#eef0e9"/>
  <rect x="790" y="134" width="310" height="415" rx="8" fill="#283d30"/>
  <path d="M1015 134H1100V355L1040 385Z" fill="#354c3a"/>
  <path d="M790 413L1100 333V549H790Z" fill="#3e5540"/>
  {[0,1,2,3,4,5].map(i=><g key={i}><path d={`M${811+i*52} 157V440`} fill="none" stroke="#52664f" strokeWidth=".6"/><path d={`M810 ${170+i*49}H1081`} fill="none" stroke="#52664f" strokeWidth=".6"/></g>)}
  <circle cx="1037" cy="198" r="25" fill="#d9b956"/>
  <path d="M810 428L920 373L1080 421L978 471Z" fill="#203127"/>
  <path d="M825 303L859 288L886 301V424L852 441L825 428Z" fill="#809077"/>
  <path d="M852 316L886 301V424L852 441Z" fill="#546a50"/>
  {[0,1,2,3,4,5].map(i=><g key={i}><path d={`M832 ${317+i*18}L846 ${311+i*18}`} fill="none" stroke="#dbe0ce" strokeWidth="3"/><path d={`M858 ${323+i*18}L878 ${314+i*18}`} fill="none" stroke="#dbe0ce" strokeWidth="3"/></g>)}
  <path d="M874 230L944 207L991 231V413L923 441L874 417Z" fill="#f2f0df"/>
  <path d="M923 255L991 231V413L923 441Z" fill="#b7c2a9"/>
  <path d="M874 230L944 207L991 231L923 255Z" fill="#d9dfca"/>
  {[0,1,2,3,4,5,6].map(i=><g key={i}><path d={`M884 ${247+i*23}L913 ${260+i*23}`} fill="none" stroke="#a3b198" strokeWidth="5"/><path d={`M933 ${269+i*23}L980 ${252+i*23}`} fill="none" stroke="#60795e" strokeWidth="5"/></g>)}
  <path d="M990 315L1028 301L1060 317V425L1023 443L990 427Z" fill="#d2b75d"/>
  <path d="M1023 333L1060 317V425L1023 443Z" fill="#ad9146"/>
  {[0,1,2,3].map(i=><g key={i}><path d={`M999 ${332+i*22}L1015 ${339+i*22}`} fill="none" stroke="#f0e5bd" strokeWidth="4"/><path d={`M1030 ${341+i*22}L1052 ${331+i*22}`} fill="none" stroke="#f0e5bd" strokeWidth="4"/></g>)}
  <rect x="810" y="462" width="270" height="65" rx="5" fill="#f2f0df"/>
  <path d="M825 510H1065" fill="none" stroke="#c3cdb9" strokeWidth="1"/>
  <path d="M825 478V510" fill="none" stroke="#c3cdb9" strokeWidth="1"/>
  <path d="M838 500L873 487L911 492L952 478L998 484L1058 470" fill="none" stroke="#5b7536" strokeWidth="3"/>
  <path d="M816 170H857" fill="none" stroke="#e6e8d8" strokeWidth="3"/>
  <path d="M816 180H840" fill="none" stroke="#e6e8d8" strokeWidth="3"/>
 </g>;
}
