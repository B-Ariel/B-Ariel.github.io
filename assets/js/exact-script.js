/* Formatação do menu lateral
*/
function toggleNav(x) {
    const sidenav = document.getElementById("mySidenav");
    const menu = document.getElementById("menu-hamburguer");

    if (sidenav.style.width === "250px") {
        sidenav.style.width = "0";
        menu.style.marginLeft = "0";
    } else {
        sidenav.style.width = "250px";
        menu.style.marginLeft = "250px";
    }

    x.classList.toggle("change-menu");
}

var dropdown = document.getElementsByClassName("dropdown-btn");
var i;

for (i = 0; i < dropdown.length; i++) {
    dropdown[i].addEventListener("click", function () {
        this.classList.toggle("active");
        var dropdownContent = this.nextElementSibling;
        if (dropdownContent.style.display === "block") {
            dropdownContent.style.display = "none";
        } else {
            dropdownContent.style.display = "block";
        }
    });
}

/* Formatação do gerenciador de janelas
*/
// Gerenciador
class WindowManager {
    constructor(desktop) {
        this.desktop = desktop;
        this.windows = [];
        this.zIndex = 10;
        this.windowCounter = 0;
    }

    create(title, content = "", options = {}) {
        const position = this.getNextPosition(
            options.width || this.desktop.clientWidth * 0.7,
            options.height || this.desktop.clientHeight * 0.7
        );

        const win = new ManagedWindow(
            this,
            title,
            content,
            {
                x: options.x ?? position.x,
                y: options.y ?? position.y,
                width: options.width || this.desktop.clientWidth * 0.7,
                height: options.height || this.desktop.clientHeight * 0.7
            }
        );

        this.windows.push(win);
        this.focus(win);

        return win;
    }

    getNextPosition(width, height) {
        const desktopWidth = this.desktop.clientWidth;
        const desktopHeight = this.desktop.clientHeight;
        const maxX = Math.max(0, desktopWidth - width);
        const maxY = Math.max(0, desktopHeight - height);
        const step = Math.max(12, this.desktop.clientWidth * 0.025);
        const maxSteps = Math.max(
            1,
            Math.floor(Math.min(maxX, maxY) / step) + 1
        );
        const index = this.windowCounter++ % maxSteps;

        return {
            x: Math.min(index * step, maxX),
            y: Math.min(index * step, maxY)
        };
    }

    getToolbarHeight() {
        const toolbar = document.querySelector(".toolbar");
        return toolbar ? toolbar.offsetHeight : 0;
    }

    focus(win) {
        this.zIndex++;
        this.windows.forEach(w => {
            w.el.classList.remove("focus");
        });
        win.el.classList.add("focus");
        win.el.style.zIndex = this.zIndex;
    }

    remove(win) {
        this.windows = this.windows.filter(w => w !== win);
        win.el.remove();
        this.layoutMinimized();
    }

    focusNext() {
        const visible = this.windows
            .filter(w => w.state !== "minimized")
            .sort((a, b) => {
                return Number(b.el.style.zIndex) -
                    Number(a.el.style.zIndex);
            });

        if (visible.length) {
            this.focus(visible[0]);
        }
    }

    layoutMinimized() {
        const minimized = this.windows.filter(
            w => w.state === "minimized"
        );

        if (!minimized.length) return;

        const width = this.desktop.clientWidth;
        const height = this.desktop.clientHeight;
        const itemWidth = width / minimized.length;

        minimized.forEach((win, index) => {
            win.el.style.width = `${itemWidth}px`;
            win.el.style.height = `${this.getToolbarHeight()}px`;
            win.el.style.left = `${index * itemWidth}px`;
            win.el.style.top = `${height - this.getToolbarHeight()}px`;
            win.el.style.zIndex = 100 + index;
        });
    }

    updateViewport() {
        this.windows.forEach(win => {
            win.minWidth = Math.max(192, this.desktop.clientWidth * 0.18);
            win.minHeight = Math.max(128, this.desktop.clientHeight * 0.16);

            if (win.state === "maximized") {
                win.applyMaximize();
                return;
            }

            if (win.state === "minimized") return;

            win.keepInside();
        });

        this.layoutMinimized();
    }
}

// Cada janela
class ManagedWindow {
    constructor(manager, title, content, options) {
        this.manager = manager;
        this.state = "normal";
        this.previousGeometry = null;
        this.x = options.x;
        this.y = options.y;
        this.width = options.width;
        this.height = options.height;
        this.minWidth = Math.max(192, manager.desktop.clientWidth * 0.18);
        this.minHeight = Math.max(128, manager.desktop.clientHeight * 0.16);
        this.id = crypto.randomUUID
            ? crypto.randomUUID()
            : `window-${Date.now()}-${Math.random()}`;
        this.create(title, content);
    }

    create(title, content) {
        this.el = document.createElement("div");
        this.el.className = "window";
        this.el.style.left = `${this.x}px`;
        this.el.style.top = `${this.y}px`;
        this.el.style.width = `${this.width}px`;
        this.el.style.height = `${this.height}px`;
        this.el.innerHTML = `
                    <div class="win-header">

                        <span class="win-title"></span>

                        <div class="win-controls">

                            <button class="win-control win-min"
                                title="Minimizar">_</button>

                            <button class="win-control win-max"
                                title="Maximizar">O</button>

                            <button class="win-control win-close"
                                title="Fechar">X</button>

                        </div>
                    </div>

                    <div class="win-body"></div>

                    <div class="win-resize win-n"></div>
                    <div class="win-resize win-s"></div>
                    <div class="win-resize win-e"></div>
                    <div class="win-resize win-w"></div>
                    <div class="win-resize win-ne"></div>
                    <div class="win-resize win-nw"></div>
                    <div class="win-resize win-se"></div>
                    <div class="win-resize win-sw"></div>
                `;

        this.header = this.el.querySelector(".win-header");
        this.body = this.el.querySelector(".win-body");
        this.el.querySelector(".win-title").textContent = title;
        if (content instanceof Node) {
            this.body.appendChild(content);
        } else {
            this.body.textContent = content;
        }
        this.manager.desktop.appendChild(this.el);
        this.events();
        this.drag();
        this.resizeEvents();
    }

    events() {
        this.el.addEventListener("pointerdown", () => {
            if (this.state !== "minimized") {
                this.manager.focus(this);
            }
        });

        this.el.querySelector(".win-min").onclick = () => {
            this.minimize();
        };

        this.el.querySelector(".win-max").onclick = () => {
            this.toggleMaximize();
        };

        this.el.querySelector(".win-close").onclick = () => {
            this.close();
        };

        this.header.addEventListener("dblclick", (e) => {
            if (e.target.closest(".win-controls")) return;
            this.toggleMaximize();
        });
    }

    saveGeometry() {
        this.previousGeometry = {
            x: this.el.offsetLeft,
            y: this.el.offsetTop,
            width: this.el.offsetWidth,
            height: this.el.offsetHeight
        };
    }

    restoreGeometry() {
        if (!this.previousGeometry) return;

        this.x = this.previousGeometry.x;
        this.y = this.previousGeometry.y;
        this.width = this.previousGeometry.width;
        this.height = this.previousGeometry.height;
        this.el.style.left = `${this.x}px`;
        this.el.style.top = `${this.y}px`;
        this.el.style.width = `${this.width}px`;
        this.el.style.height = `${this.height}px`;
        this.keepInside();
    }

    minimize() {
        if (this.state === "minimized") return;
        if (this.state === "maximized") {
            this.restoreGeometry();
        } else {
            this.saveGeometry();
        }

        this.state = "minimized";
        this.el.classList.remove("max", "focus");
        this.el.classList.add("min");
        this.manager.layoutMinimized();
        this.manager.focusNext();
    }

    maximize() {
        if (this.state === "maximized") return;

        this.saveGeometry();
        this.state = "maximized";
        this.el.classList.remove("min");
        this.el.classList.add("max");
        this.applyMaximize();
        this.manager.focus(this);
    }

    applyMaximize() {
        this.el.style.left = "0px";
        this.el.style.top = "0px";
        this.el.style.width = "100%";
        this.el.style.height = "100%";
    }

    toggleMaximize() {
        if (this.state === "maximized") {
            this.restore();
        } else {
            this.maximize();
        }
    }

    restore() {
        if (this.state === "normal") return;

        this.el.classList.remove("min", "max");
        this.state = "normal";
        this.el.style.height = `${this.height}px`;
        this.el.style.width = `${this.width}px`;
        this.restoreGeometry();
        this.manager.focus(this);
        this.manager.layoutMinimized();
    }

    close() {
        this.manager.remove(this);
    }

    keepInside() {
        const desktop = this.manager.desktop;
        const maxX = Math.max(
            0,
            desktop.clientWidth - this.el.offsetWidth
        );
        const maxY = Math.max(
            0,
            desktop.clientHeight - this.el.offsetHeight
        );
        const x = Math.min(maxX, Math.max(0, this.el.offsetLeft));
        const y = Math.min(maxY, Math.max(0, this.el.offsetTop));

        this.el.style.left = `${x}px`;
        this.el.style.top = `${y}px`;
        this.x = x;
        this.y = y;
    }

    drag() {
        this.header.addEventListener("pointerdown", (e) => {
            if (e.target.closest(".win-controls")) return;
            if (this.state === "maximized") return;
            if (this.state === "minimized") {
                this.restore();
                return;
            }

            e.preventDefault();

            this.manager.focus(this);

            const desktopRect =
                this.manager.desktop.getBoundingClientRect();
            const rect = this.el.getBoundingClientRect();
            const offsetX = e.clientX - rect.left;
            const offsetY = e.clientY - rect.top;
            const header = this.header;

            header.setPointerCapture(e.pointerId);

            const onMove = (event) => {
                const maxX = Math.max(
                    0,
                    this.manager.desktop.clientWidth -
                    this.el.offsetWidth
                );
                const maxY = Math.max(
                    0,
                    this.manager.desktop.clientHeight -
                    this.el.offsetHeight
                );
                const x = Math.min(
                    maxX,
                    Math.max(
                        0,
                        event.clientX -
                        desktopRect.left -
                        offsetX
                    )
                );
                const y = Math.min(
                    maxY,
                    Math.max(
                        0,
                        event.clientY - desktopRect.top - offsetY
                    )
                );

                this.el.style.left = `${x}px`;
                this.el.style.top = `${y}px`;
                this.x = x;
                this.y = y;
            };

            const onUp = () => {
                header.removeEventListener("pointermove", onMove);
                header.removeEventListener("pointerup", onUp);
                header.removeEventListener("pointercancel", onUp);
            };
            header.addEventListener("pointermove", onMove);
            header.addEventListener("pointerup", onUp);
            header.addEventListener("pointercancel", onUp);
        });
    }

    resizeEvents() {
        const handles = this.el.querySelectorAll(".win-resize");
        handles.forEach(handle => {
            handle.addEventListener("pointerdown", (e) => {
                if (this.state !== "normal") return;

                e.preventDefault();
                e.stopPropagation();

                this.manager.focus(this);

                const direction = [...handle.classList]
                    .find(c => c.startsWith("win-") && c !== "win-resize")
                    .replace("win-", "");
                const startX = e.clientX;
                const startY = e.clientY;
                const startLeft = this.el.offsetLeft;
                const startTop = this.el.offsetTop;
                const startWidth = this.el.offsetWidth;
                const startHeight = this.el.offsetHeight;
                const desktop = this.manager.desktop;

                handle.setPointerCapture(e.pointerId);

                const onMove = (event) => {
                    const dx = event.clientX - startX;
                    const dy = event.clientY - startY;
                    let left = startLeft;
                    let top = startTop;
                    let width = startWidth;
                    let height = startHeight;

                    if (direction.includes("e")) {
                        width = Math.min(
                            desktop.clientWidth - startLeft,
                            Math.max(this.minWidth, startWidth + dx)
                        );
                    }

                    if (direction.includes("s")) {
                        height = Math.min(
                            desktop.clientHeight - startTop,
                            Math.max(this.minHeight, startHeight + dy)
                        );
                    }

                    if (direction.includes("w")) {
                        const newLeft = Math.max(
                            0,
                            Math.min(
                                startLeft + dx,
                                startLeft + startWidth - this.minWidth
                            )
                        );

                        left = newLeft;
                        width = startWidth + startLeft - newLeft;
                    }

                    if (direction.includes("n")) {
                        const newTop = Math.max(
                            0,
                            Math.min(
                                startTop + dy,
                                startTop + startHeight - this.minHeight
                            )
                        );
                        top = newTop;
                        height = startHeight + startTop - newTop;
                    }

                    this.el.style.left = `${left}px`;
                    this.el.style.top = `${top}px`;
                    this.el.style.width = `${width}px`;
                    this.el.style.height = `${height}px`;
                    this.x = left;
                    this.y = top;
                    this.width = width;
                    this.height = height;
                };

                const onUp = () => {
                    handle.removeEventListener("pointermove", onMove);
                    handle.removeEventListener("pointerup", onUp);
                    handle.removeEventListener("pointercancel", onUp);
                };

                handle.addEventListener("pointermove", onMove);
                handle.addEventListener("pointerup", onUp);
                handle.addEventListener("pointercancel", onUp);
            });
        });
    }
}


// inicialização
const desktop = document.getElementById("desktop");
const manager = new WindowManager(desktop);
// Catálogo de arquivos
const files = {
    "Leia-me": {
        url: "/src/exact-science/readme.txt",
        mode: "window"
    },
    "Terminal": {
        url: "/src/exact-science/terminal.html",
        mode: "window"
    },
    "Licença": {
        url: "/LICENSE.TXT",
        mode: "tab"
    },
    "Calculadora": {
        url: "/index.html",
        mode: "tab"
    },
    "Exercícios": {
        url: "/urllist.txt",
        mode: "window"
    }
};
window.files = files; // // Terminal recebe o catálogo

// Gerenciador de abertura de arquivos
function createWindow(title) {

    const file = files[title];

    if (!file) {
        console.error(`Arquivo não encontrado: ${title}`);
        return;
    }

    // Abre em outra guia
    if (file.mode === "tab") {
        window.open(file.url, "_blank", "noopener,noreferrer");
        return;
    }

    // Cria uma janela interna
    const iframe = document.createElement("iframe");

    if (file.url) {
        iframe.src = file.url;
    } else {
        iframe.srcdoc = `
            <h2>${title}</h2>
            <p>Este arquivo ainda não possui conteúdo.</p>
        `;
    }

    iframe.title = title;
    iframe.loading = "lazy";

    return manager.create(title, iframe);
}

// Execução da tela inicial
createWindow("Leia-me");

// Ajusta as janelas quando a tela muda de tamanho
window.addEventListener("resize", () => {
    manager.updateViewport();
});

// Ouvinte do menu lateral
document.getElementById("mySidenav").addEventListener("click", (e) => {
    const a = e.target.closest("a[data-arquivo]");
    if (!a) return;
    e.preventDefault();
    createWindow(a.dataset.arquivo);
});