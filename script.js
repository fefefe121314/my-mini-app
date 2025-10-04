document.addEventListener('DOMContentLoaded', function () {
    const tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();

    // !!! ВАЖНО: СЮДА НУЖНО БУДЕТ ВСТАВИТЬ АДРЕС ВАШЕГО СЕРВЕРА
    const BACKEND_URL = 'http://127.0.0.1:8000'; // Замените на публичный URL на этапе 4
    
    const tournamentsContainer = document.getElementById('tournaments-container');
    const loader = document.getElementById('loader');
    const modal = document.getElementById('package-modal');
    const modalPackages = document.getElementById('modal-packages');
    const modalCloseBtn = document.getElementById('modal-close-btn');

    let allData = {};
    let selectedTournament = null;

    async function fetchData() {
        try {
            const response = await fetch(`${BACKEND_URL}/data`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            allData = await response.json();
            displayTournaments(allData.tournaments);
        } catch (error) {
            console.error("Could not fetch data:", error);
            loader.textContent = "// ОШИБКА СВЯЗИ С СЕРВЕРОМ";
        } finally {
            loader.style.display = 'none';
        }
    }

    function displayTournaments(tournaments) {
        tournamentsContainer.innerHTML = '';
        tournaments.forEach(tournament => {
            // Найдем базовую цену для отображения (цена простого билета)
            const basePriceInfo = allData.prices.find(p => p.name.toLowerCase().includes('билет'));
            const basePrice = basePriceInfo ? `${basePriceInfo.price} ₽` : 'Цена';

            const card = document.createElement('div');
            card.className = 'tournament-card';
            card.innerHTML = `
                <img src="${tournament.image_url}" alt="${tournament.name}" class="card-image">
                <div class="card-content">
                    <h2 class="card-title">${tournament.name}</h2>
                    <p class="card-venue">${tournament.venue}</p>
                    <div class="card-footer">
                        <span class="price">от ${basePrice}</span>
                        <button class="buy-btn" data-tournament='${JSON.stringify(tournament)}'>Купить билет</button>
                    </div>
                </div>
            `;
            tournamentsContainer.appendChild(card);
        });
    }

    tournamentsContainer.addEventListener('click', function(e) {
        if (e.target.classList.contains('buy-btn')) {
            selectedTournament = JSON.parse(e.target.dataset.tournament);
            openPackageModal();
        }
    });

    function openPackageModal() {
        modalPackages.innerHTML = '';
        allData.prices.forEach(priceInfo => {
            const packageBtn = document.createElement('button');
            packageBtn.className = 'package-btn';
            packageBtn.textContent = `${priceInfo.name} - ${priceInfo.price} ₽`;
            packageBtn.addEventListener('click', () => handlePurchase(priceInfo));
            modalPackages.appendChild(packageBtn);
        });
        modal.style.display = 'flex';
    }
    
    modalCloseBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    async function handlePurchase(priceInfo) {
        // Показываем пользователю, что идет процесс
        modal.innerHTML = `<div class="loader">ОФОРМЛЯЕМ БИЛЕТ...</div>`;

        const registrationData = {
            user_id: tg.initDataUnsafe.user.id,
            username: tg.initDataUnsafe.user.username,
            tournament: selectedTournament.name,
            package: priceInfo.name,
            price: priceInfo.price
        };

        try {
            const response = await fetch(`${BACKEND_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(registrationData)
            });

            if (response.ok) {
                tg.showAlert('Успешно! Ваш билет отправлен в чат с ботом.');
                tg.close();
            } else {
                throw new Error('Ошибка регистрации на сервере.');
            }
        } catch (error) {
            console.error("Purchase error:", error);
            tg.showAlert('Произошла ошибка. Попробуйте снова.');
            // Возвращаем модальное окно в исходное состояние
            modal.style.display = 'none'; 
        }
    }

    fetchData();
});