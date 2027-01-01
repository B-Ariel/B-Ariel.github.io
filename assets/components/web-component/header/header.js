/*----------*----------*----------*/

// Componentes Web para o header
// Será inserido o cabeçalho
class AppHeader extends HTMLElement {
    connectedCallback() {
        this.innerHTML = `
            <h1 class="mark no-style">
                <a href="index.html">
                    <div class="icon-flip">
                        <img src="/assets/img/icones/my-blog-logo/my-blog-mark-circle-black.png" alt="Ícone </> em círculo preto." class="icon-front">
                        <img src="/assets/img/icones/my-blog-logo/my-blog-mark-circle-white.png" alt="Ícone </> em círculo branco." class="icon-back">
                    </div>
                    <em>Meu Blog</em>
                </a>
            </h1>

            <h2>
                🤓☝️ Seja muito bem-vindo ao espaço onde guardo minhas anotações 😎
            </h2>

            <nav class="links-header">
                <a href="index.html" target="_self">
                    Página inicial
                </a>
                <a href="src/about.html" target="_self">
                    Sobre mim
                </a>
                <a href="src/my-links.html" target="_self">
                    Meus links
                </a>
            </nav>
        `;
    }
}

customElements.define("app-header", AppHeader);

/*----------*----------*----------*/