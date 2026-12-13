const STORAGE_KEY = 'studyspace_classes_v1';

const INITIAL_CLASSES = [
    {
        id: 'demo-1',
        course: 'JavaScript Básico',
        number: 1,
        title: 'Introducción a Variables',
        url: 'https://www.youtube.com/watch?v=W6NZfCO5SIk'
    },
    {
        id: 'demo-2',
        course: 'JavaScript Básico',
        number: 2,
        title: 'Funciones y Alcance',
        url: 'https://www.youtube.com/watch?v=N8ap4k_1QEQ'
    }
];

let memoryClasses = null;
let currentCourse = null;
let currentClassId = null;

const $ = (id) => document.getElementById(id);

const escapeHTML = (text) => String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const PLACEHOLDER = `
    <div class="video-placeholder">
        <span class="play-icon"></span>
        <p>Selecciona una clase para reproducir</p>
    </div>`;

const getYouTubeId = (url) => {
    const cleanUrl = String(url || '').trim();
    const regExp = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})(?![\w-])/;
    const match = cleanUrl.match(regExp);
    if (match) return match[1];
    return /^[\w-]{11}$/.test(cleanUrl) ? cleanUrl : null;
};

const getEmbedUrl = (url) => {
    const videoId = getYouTubeId(url);
    return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
};

const readStorage = () => {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
};

const writeStorage = (value) => {
    try {
        localStorage.setItem(STORAGE_KEY, value);
        return true;
    } catch {
        return false;
    }
};

const getClasses = () => {
    if (Array.isArray(memoryClasses)) {
        return [...memoryClasses];
    }

    const raw = readStorage();
    if (raw === null) {
        memoryClasses = [...INITIAL_CLASSES];
        writeStorage(JSON.stringify(memoryClasses));
        return [...memoryClasses];
    }

    try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            memoryClasses = parsed;
            return [...memoryClasses];
        }
    } catch {
        // Si el JSON estaba corrupto, se reinicia de forma segura
    }

    memoryClasses = [];
    return [];
};

const saveClasses = (classes) => {
    memoryClasses = [...classes];
    const ok = writeStorage(JSON.stringify(memoryClasses));
    if (!ok) {
        console.warn('No se pudo escribir en localStorage; los datos se mantienen en memoria durante esta sesión.');
    }
};

const addClass = ({ course, number, title, url }) => {
    const classes = getClasses();
    const newItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        course,
        number,
        title,
        url
    };
    classes.push(newItem);
    saveClasses(classes);
};

const deleteClass = (id) => {
    const updated = getClasses().filter((c) => c.id !== id);
    saveClasses(updated);
};

const getCourses = () =>
    [...new Set(getClasses().map((c) => c.course))].sort((a, b) => a.localeCompare(b, 'es'));

const handleAddClass = (e) => {
    e.preventDefault();
    const course = $('course-name').value.trim();
    const number = parseInt($('class-number').value, 10);
    const title = $('class-title').value.trim();
    const url = $('youtube-link').value.trim();

    if (!course || !title || Number.isNaN(number) || number < 1) {
        alert('Completa el curso, un número de clase mayor a 0 y el título.');
        return;
    }
    if (!getEmbedUrl(url)) {
        alert('Ingresa un enlace o ID válido de YouTube.');
        return;
    }

    addClass({ course, number, title, url });
    e.target.reset();
    currentCourse = course;
    render();
};

const render = () => {
    const classes = getClasses();
    const courses = getCourses();
    if (!courses.includes(currentCourse)) {
        currentCourse = courses[0] || null;
    }

    $('class-count').textContent =
        `${classes.length} ${classes.length === 1 ? 'clase guardada' : 'clases guardadas'}`;

    $('course-list').innerHTML = courses
        .map((course) => `<option value="${escapeHTML(course)}">`)
        .join('');

    $('tabs-container').innerHTML = courses
        .map((course) => `
            <button type="button"
                    class="tab ${course === currentCourse ? 'active' : ''}"
                    data-course="${escapeHTML(course)}">${escapeHTML(course)}</button>
        `)
        .join('');

    const list = classes
        .filter((c) => c.course === currentCourse)
        .sort((a, b) => a.number - b.number);

    $('class-list-container').innerHTML = list
        .map((c) => `
            <div class="class-item ${c.id === currentClassId ? 'active' : ''}" data-id="${escapeHTML(c.id)}">
                <button type="button" class="class-play">
                    <span class="class-number">${escapeHTML(c.number)}</span>
                    <span class="class-title">${escapeHTML(c.title)}</span>
                </button>
                <button type="button" class="class-delete" aria-label="Eliminar clase" title="Eliminar clase">&times;</button>
            </div>
        `)
        .join('') || '<p class="empty">Aún no hay clases en este curso. Agrega la primera con el formulario.</p>';
};

const playClass = (id) => {
    const data = getClasses().find((c) => c.id === id);
    if (!data) return;
    const embedUrl = getEmbedUrl(data.url);
    if (!embedUrl) return;

    currentClassId = id;
    $('player-container').innerHTML = `
        <iframe src="${embedUrl}?autoplay=1"
                title="Reproductor de la clase"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                referrerpolicy="strict-origin-when-cross-origin"
                allowfullscreen></iframe>`;
    $('display-title').textContent = `Clase ${data.number}: ${data.title}`;
    $('display-course').textContent = data.course;
    render();

    if (window.innerWidth < 1024) {
        $('player-container').scrollIntoView({ behavior: 'smooth' });
    }
};

const removeClass = (id) => {
    if (!confirm('¿Estás seguro de eliminar esta clase?')) return;
    deleteClass(id);

    if (currentClassId === id) {
        currentClassId = null;
        $('player-container').innerHTML = PLACEHOLDER;
        $('display-title').textContent = 'Ninguna clase seleccionada';
        $('display-course').textContent = '';
    }
    render();
};

document.addEventListener('DOMContentLoaded', () => {
    $('add-class-form').addEventListener('submit', handleAddClass);

    $('tabs-container').addEventListener('click', (e) => {
        const tab = e.target.closest('.tab');
        if (!tab) return;
        currentCourse = tab.dataset.course;
        render();
    });

    $('class-list-container').addEventListener('click', (e) => {
        const item = e.target.closest('.class-item');
        if (!item) return;
        if (e.target.closest('.class-delete')) {
            removeClass(item.dataset.id);
        } else if (e.target.closest('.class-play')) {
            playClass(item.dataset.id);
        }
    });

    render();
});
