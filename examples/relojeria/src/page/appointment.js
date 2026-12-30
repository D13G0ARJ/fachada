const THURSDAY = 4;
const DATES = 3;
/** Hace falta una semana para preparar la visita. */
const NOTICE_DAYS = 7;
const longDate = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' });

function nextThursdays() {
    const day = new Date();
    day.setDate(day.getDate() + NOTICE_DAYS);
    day.setDate(day.getDate() + ((THURSDAY - day.getDay() + 7) % 7));
    return Array.from({ length: DATES }, (_, i) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + i * 7));
}

const RULES = {
    name: (value) => (value.trim() ? '' : 'Falta tu nombre.'),
    email: (value) => {
        if (!value.trim()) return 'Falta el correo: ahí confirmamos la hora.';
        return /^\S+@\S+\.\S+$/.test(value.trim()) ? '' : 'Revisa el correo: tiene que ser como ana@example.com.';
    },
};

export function setupAppointment(form) {
    const done = form.parentElement.querySelector('.receipt');
    const dates = form.querySelector('.dates');
    nextThursdays().forEach((date, i) => {
        const label = document.createElement('label');
        const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'date', value: longDate.format(date), checked: i === 0 });
        const text = document.createElement('span');
        text.textContent = longDate.format(date);
        label.append(input, text);
        dates.append(label);
    });

    const check = (name) => {
        const field = form.elements[name];
        const message = RULES[name](field.value);
        form.querySelector(`#${name}-error`).textContent = message;
        field.setAttribute('aria-invalid', String(Boolean(message)));
        return !message;
    };

    Object.keys(RULES).forEach((name) => {
        const field = form.elements[name];
        field.addEventListener('blur', () => field.value && check(name));
        field.addEventListener('input', () => field.getAttribute('aria-invalid') === 'true' && check(name));
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const wrong = Object.keys(RULES).filter((name) => !check(name));
        if (wrong.length) {
            form.elements[wrong[0]].focus();
            return;
        }
        const data = new FormData(form);
        done.querySelector('[data-out=date]').textContent = data.get('date');
        done.querySelector('[data-out=place]').textContent = data.get('place');
        done.querySelector('[data-out=email]').textContent = data.get('email');
        form.hidden = true;
        done.hidden = false;
        done.focus();
    });

    done.querySelector('button').addEventListener('click', () => {
        done.hidden = true;
        form.hidden = false;
        form.elements.name.focus();
    });
}
