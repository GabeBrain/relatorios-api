/** Only price changes gain precision when one decimal would hide their sign/value. */
export function maceioPriceVariation(value:number) {
  const precision=value!==0&&Math.abs(value)<.05?2:1;
  const rounded=Number(value.toFixed(precision));
  return `${(Object.is(rounded,-0)?0:rounded).toLocaleString('pt-BR',{maximumFractionDigits:precision})}%`;
}
