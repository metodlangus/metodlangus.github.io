const { parseDocument } = require('htmlparser2');

function extractImages(html) {
    const nodes = [];
    const roots = parseDocument(html).children;
    for (let i = roots.length - 1; i >= 0; i--) {
        nodes.push(roots[i]);
    }

    const images = [];
    while (nodes.length > 0) {
        const node = nodes.pop();
        if (node.type === 'tag' && node.name === 'img') {
            images.push(node.attribs);
        }

        for (let i = (node.children?.length || 0) - 1; i >= 0; i--) {
            nodes.push(node.children[i]);
        }
    }

    return images;
}

module.exports = extractImages;
