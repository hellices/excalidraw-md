# Excalidraw Markdown Preview

Render [Excalidraw](https://excalidraw.com/) diagrams directly in VS Code's Markdown preview — just like Mermaid.

## Usage

Wrap Excalidraw JSON inside a fenced code block:

````md
```excalidraw
{
  "type": "excalidraw",
  "version": 2,
  "elements": [
    {
      "id": "1",
      "type": "rectangle",
      "x": 100, "y": 100,
      "width": 200, "height": 100,
      "strokeColor": "#1e1e1e",
      "backgroundColor": "#a5d8ff",
      "fillStyle": "hachure",
      "strokeWidth": 2,
      "roughness": 1,
      "opacity": 100,
      "angle": 0,
      "roundness": null
    }
  ],
  "appState": { "viewBackgroundColor": "#ffffff" }
}
```
````

Open the Markdown preview (`Cmd+Shift+V` / `Ctrl+Shift+V`) and the diagram renders with hand-drawn style via [rough.js](https://roughjs.com/).

You can copy JSON from any `.excalidraw` file and paste it directly into the code block.

## Supported Elements

| Element | Notes |
|---------|-------|
| rectangle | fill, stroke, hachure, roundness |
| ellipse | fill, stroke |
| diamond | fill, stroke |
| line | multi-point paths |
| arrow | arrowheads (start/end) |
| freedraw | freehand paths |
| text | multi-line, font families, alignment |
| image | placeholder |
| frame | dashed outline |

## Development

```sh
npm install
npm run build   # one-time build
npm run watch   # watch mode
```

Press **F5** in VS Code to launch the Extension Development Host.

## License

MIT
