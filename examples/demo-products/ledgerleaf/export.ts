/** First-party demonstration. Only the four documented CSV fields are exported. */
export interface Invoice { number:string; date:string; total:string; currency:string }
export function exportInvoices(invoices:readonly Invoice[]) {
  const rows=[['number','date','total','currency'],...invoices.map(invoice=>[
    invoice.number,invoice.date,invoice.total,invoice.currency
  ])];
  return rows.map(row=>row.map(cell=>'"'+cell.replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
