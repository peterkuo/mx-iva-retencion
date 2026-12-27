# MX CFDI IVA & Retenciones

A 100% offline Mexico freelancer (Persona Física) CFDI 4.0 invoice & tax withholding calculator (`data-region="MX"`). Computes net bank deposit and required invoice subtotal when billing a Mexican company (Persona Moral) or individual (Persona Física).

## Features

- **Forward & Reverse modes**: Calculate `Subtotal → Net deposit` or reverse-solve `Target net → Subtotal` to the exact centavo.
- **PFAE & RESICO regimes**: Supports PFAE / Servicios Profesionales (`10%` ISR withholding, LISR Art. 106) and RESICO (`1.25%` ISR withholding, LISR Art. 113-J) with instant side-by-side cash-flow comparison.
- **2/3 IVA retention & Border Zone**: Automatically deducts `2/3` of transferred IVA (`10.6667%` on `16%` standard IVA, or `5.3333%` on `8%` border-zone IVA under LIVA Art. 1-A & Art. 3 RLIVA), plus shows remaining `1/3` IVA payable to SAT.
- **Persona Física option**: Collapsible fiscal options allow switching receptor to Persona Física (`0%` withholdings) and adding an optional service description for A4 printing.
- **Offline & A4 Print**: Pure integer-centavo math, bilingual Spanish (`es`) and English (`en`) UI during Beta, copyable CFDI summary, and clean A4 print layout.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/mx-iva-retencion/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open the saved file in a browser with JavaScript enabled. Download it again for updates.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
