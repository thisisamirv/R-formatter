# Development

```powershell
npm install
npm run build
npm test
```

Press `F5` in VS Code from the repository root to launch an Extension Development Host.

## Packaging

```powershell
npm run package:marketplace
```

## Local Installation

Package the extension and install the generated VSIX directly into VS Code:

```powershell
npm run package:marketplace
code --install-extension .\r-formatter-<version>.vsix --force
```

Alternatively, in VS Code open the Command Palette, run **Extensions: Install from VSIX…**, and select the `.vsix` file.
