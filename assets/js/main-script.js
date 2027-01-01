// Visualização de cartões
{
    const cardView = document.querySelector(".card-view");
    const cards = document.querySelectorAll(".card-view .column");

    const btnList = document.getElementById("btn-list");
    const btnGrid = document.getElementById("btn-grid");
    const btnFlip = document.getElementById("btn-flip");
    
    const carouselControls = document.querySelector(".card-carousel-controls");
    const nextCardButton = document.getElementById("next-card");
    const prevCardButton = document.getElementById("prev-card");

    let currentIndex = 0;
    let animating = false;
    let animationTimer = null;
    const animationDuration = 900;

    function resetCards() {
        clearTimeout(animationTimer);
        animating = false;
        cards.forEach(card => {
            card.classList.remove(
                "active",
                "exit-left",
                "exit-right",
                "enter-left",
                "enter-right"
            );
        });

    }

    function listView() {
        resetCards();
        cardView.classList.remove(
            "flip-view",
            "grid-view"
        );
        currentIndex = 0;
        carouselControls.style.display = "none";

    }

    function gridView() {
        resetCards();
        cardView.classList.remove("flip-view");
        cardView.classList.add("grid-view");
        currentIndex = 0;
        carouselControls.style.display = "none";
    }

    function flipView() {
        resetCards();
        cardView.classList.remove("grid-view");
        cardView.classList.add("flip-view");
        currentIndex = 0;
        cards.forEach(card => {
            card.style.width = "";
        });

        cards[currentIndex].classList.add("active");
        carouselControls.style.display = "flex";
    }

    function changeCard(direction) {
        if (animating) return;
        if (!cardView.classList.contains("flip-view")) return;
        animating = true;
        const currentCard = cards[currentIndex];
        let nextIndex = currentIndex + direction;
        if (nextIndex >= cards.length) {
            nextIndex = 0;
        }

        if (nextIndex < 0) {
            nextIndex = cards.length - 1;
        }

        const nextCard = cards[nextIndex];
        cards.forEach(card => {
            card.classList.remove(
                "active",
                "exit-left",
                "exit-right",
                "enter-left",
                "enter-right"
            );
        });

        if (direction === 1) {
            currentCard.classList.add("exit-left");
            nextCard.classList.add("enter-right");

        } else {
            currentCard.classList.add("exit-right");
            nextCard.classList.add("enter-left");
        }

        currentIndex = nextIndex;

        animationTimer = setTimeout(() => {
            cards.forEach(card => {
                card.classList.remove(
                    "exit-left",
                    "exit-right",
                    "enter-left",
                    "enter-right"
                );
            });
            nextCard.classList.add("active");
            animating = false;
        }, animationDuration);
    }

    btnList.addEventListener("click", listView);
    btnGrid.addEventListener("click", gridView);
    btnFlip.addEventListener("click", flipView);
    nextCardButton.addEventListener("click", () => {
        changeCard(1);
    });

    prevCardButton.addEventListener("click", () => {
        changeCard(-1);
    });

    listView();
}