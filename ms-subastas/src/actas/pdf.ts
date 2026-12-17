import PDFDocument from 'pdfkit';
import { createHash } from 'node:crypto';

export async function generarActa(data: {
  id_acta: string;
  id_subasta: string;
  nombre_articulo: string;
  id_proveedor: string;
  id_usuario: string | null;
  monto_final: string | null;
  resultado: string;
  fecha_emision: Date;
}): Promise<{ pdf: Buffer; huella_sha256: string }> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 50,
    info: { Title: 'Acta de adjudicación Bid 3D' },
  });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  doc.fontSize(22).text('Bid 3D', { align: 'center' });
  doc.moveDown().fontSize(16).text('Acta de adjudicación', { align: 'center' });
  doc.moveDown().fontSize(11);
  for (const [label, value] of Object.entries({
    Acta: data.id_acta,
    Subasta: data.id_subasta,
    Artículo: data.nombre_articulo,
    Proveedor: data.id_proveedor,
    Resultado: data.resultado,
    Ganador: data.id_usuario ?? 'Sin ofertas válidas',
    'Monto final (USD)': data.monto_final ?? 'No aplica',
    'Fecha de emisión (UTC)': data.fecha_emision.toISOString(),
  }))
    doc.text(`${label}: ${value}`).moveDown(0.5);
  doc
    .moveDown()
    .fontSize(9)
    .text('Documento generado automáticamente. Saldo simulado. Sin firma notarial.');
  doc.end();
  const pdf = await done;
  return { pdf, huella_sha256: createHash('sha256').update(pdf).digest('hex') };
}
