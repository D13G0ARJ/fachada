const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class Markup {
    constructor(text) {
        this.text = text;
    }
    toString() {
        return this.text;
    }
}

const render = (value) => {
    if (value instanceof Markup) return value.text;
    if (Array.isArray(value)) return value.map(render).join('');
    if (value === null || value === undefined || value === false) return '';
    return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);
};

/** Plantilla que escapa todo lo que no venga de otra plantilla. */
export const html = (strings, ...values) => new Markup(strings.reduce((out, part, i) => out + render(values[i - 1]) + part));
export const raw = (text) => new Markup(text);
