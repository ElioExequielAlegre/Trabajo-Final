const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun } = require('docx');

const readmePath = path.join(__dirname, 'README.md');
const outPath = path.join(__dirname, 'README.docx');
const content = fs.readFileSync(readmePath, 'utf8');
const lines = content.split(/\r?\n/);

const paragraphs = [];
let inCodeBlock = false;

for (let line of lines) {
  if (line.startsWith('```')) {
    inCodeBlock = !inCodeBlock;
    continue;
  }

  if (inCodeBlock) {
    paragraphs.push(new Paragraph({
      children: [new TextRun({ text: line, font: 'Courier New' })]
    }));
    continue;
  }

  if (line.startsWith('# ')) {
    paragraphs.push(new Paragraph({ text: line.replace(/^# /, ''), heading: 'TITLE' }));
  } else if (line.startsWith('## ')) {
    paragraphs.push(new Paragraph({ text: line.replace(/^## /, ''), heading: 'HEADING_1' }));
  } else if (line.startsWith('### ')) {
    paragraphs.push(new Paragraph({ text: line.replace(/^### /, ''), heading: 'HEADING_2' }));
  } else if (line.startsWith('- ')) {
    paragraphs.push(new Paragraph({ text: line.replace(/^- /, ''), bullet: { level: 0 } }));
  } else if (line.match(/^\s+- /)) {
    const text = line.trim().replace(/^- /, '');
    paragraphs.push(new Paragraph({ text, bullet: { level: 1 } }));
  } else {
    paragraphs.push(new Paragraph({ text: line }));
  }
}

const doc = new Document({ sections: [{ properties: {}, children: paragraphs }] });

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(outPath, buffer);
  console.log('README.docx generado en', outPath);
}).catch((err) => {
  console.error('Error generando README.docx', err);
  process.exit(1);
});
