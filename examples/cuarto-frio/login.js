/** El formulario. Funciona entero sin la escena; a ella solo le avisa de lo que pasa. */
const DEMO_PASSWORD = 'demo123';
const SERVER_DELAY = 350; // ms, para que se vea el estado "Entrando…"

const form = document.querySelector('form');
const { person, password } = form.elements;
const message = document.querySelector('#message');
const submit = form.querySelector('.submit');
const reveal = form.querySelector('.reveal');
const hint = message.textContent;
let scene = null;
let busy = false;

function clearError() {
    message.textContent = hint;
    message.classList.remove('is-error');
    [person, password].forEach((field) => field.removeAttribute('aria-invalid'));
}

function showError(field, text) {
    message.textContent = text;
    message.classList.add('is-error');
    field.setAttribute('aria-invalid', 'true');
    field.focus();
}

function setBusy(on) {
    busy = on;
    submit.textContent = on ? 'Entrando…' : 'Entrar';
    submit.setAttribute('aria-disabled', String(on));
}

person.addEventListener('change', () => {
    clearError();
    scene?.nudge();
});
password.addEventListener('input', clearError);
password.addEventListener('focus', () => scene?.peek(true));
password.addEventListener('blur', () => scene?.peek(false));

reveal.addEventListener('click', () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', String(show));
});

form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (busy) return;
    clearError();
    if (!person.value) return showError(person, 'Elige tu nombre para entrar.');
    if (!password.value) return showError(password, 'Escribe tu contraseña.');

    setBusy(true);
    setTimeout(() => {
        if (password.value === DEMO_PASSWORD) {
            scene?.enter();
            message.textContent = 'Listo. Aquí se abriría el sistema.';
            return;
        }
        setBusy(false);
        showError(password, 'El nombre o la contraseña no coinciden.');
        password.select();
        scene?.refuse();
    }, SERVER_DELAY);
});

// Con ratón se empieza escribiendo; en el teléfono abriría el teclado y taparía la escena
if (Rich.canHover()) person.focus({ preventScroll: true });

// La escena llega después de que se pinte lo anterior: nada la espera
requestAnimationFrame(() => setTimeout(() => {
    scene = mountScene(document.querySelector('.doorway canvas'));
}));
