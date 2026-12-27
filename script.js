
"use strict";

/* =====================================================
   GÓC SÁCH - SCRIPT.JS
   WEBSITE GIỚI THIỆU SÁCH ĐƠN TRANG
===================================================== */

/* =====================================================
   1. KHAI BÁO BIẾN
===================================================== */

const $ = selector => document.querySelector(selector);

let books = [];
let filteredBooks = [];
let favoriteBooks = [];
let currentFeaturedIndex = 0;

const FAVORITE_KEY = "gocsach_favorites";

const bookGrid = $("#bookGrid");
const searchInput = $("#searchInput");
const categoryFilter = $("#categoryFilter");
const publisherFilter = $("#publisherFilter");
const groupFilter = $("#groupFilter");
const sortFilter = $("#sortFilter");

const resultText = $("#resultText");
const resultCount = $("#resultCount");
const emptyState = $("#emptyState");

const featuredTrack = $("#featuredTrack");
const featuredPagination = $("#featuredPagination");

const authorGrid = $("#authorGrid");
const authorGroup = $("#authorGroup");
const authorSort = $("#authorSort");

const bookModal = $("#bookModal");
const modalContent = $("#modalContent");

/* =====================================================
   2. XỬ LÝ CHUỖI
===================================================== */

function normalizeText(value) {
    return String(value ?? "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .trim();
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[char];
    });
}

/* =====================================================
   3. THÔNG TIN SÁCH
===================================================== */

function getBookId(book) {
    return String(book?.id ?? book?.bookId ?? "");
}

function getBookDescription(book) {
    return String(
        book?.shortDescription ||
        book?.shortIntro ||
        book?.introduction ||
        book?.description ||
        book?.summary ||
        "Chưa có nội dung giới thiệu."
    );
}

function getBookFullDescription(book) {
    return String(
        book?.fullDescription ||
        book?.detailedDescription ||
        book?.content ||
        book?.description ||
        book?.introduction ||
        "Nội dung chi tiết đang được cập nhật."
    );
}

function getBookYear(book) {
    return book?.publicationYear ||
        book?.publishYear ||
        book?.year ||
        "Đang cập nhật";
}

function getBookGroup(book) {
    return String(
        book?.group ||
        book?.authorGroup ||
        book?.nationality ||
        book?.origin ||
        "all"
    );
}

/* =====================================================
   4. LẤY ẢNH BÌA SÁCH - ĐÃ SỬA LỖI
===================================================== */

function getBookCover(book) {
    if (!book) return "";

    const imageManager = window.GOCSACH_IMAGES;

    // Ưu tiên hàm getBook của images.js
    if (typeof imageManager?.getBook === "function") {
        const image = imageManager.getBook(book);

        if (typeof image === "string" && image.trim()) {
            return image;
        }

        if (image && typeof image === "object") {
            return (
                image.primary ||
                image.backup ||
                image.cover ||
                image.url ||
                ""
            );
        }
    }

    // Nếu images.js chưa tải thì dùng dữ liệu sách
    return (
        book.cover ||
        book.coverImage ||
        book.image ||
        ""
    );
}

/* =====================================================
   5. SÁCH YÊU THÍCH
===================================================== */

function loadFavorites() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(FAVORITE_KEY) || "[]"
        );

        favoriteBooks = Array.isArray(saved)
            ? saved.map(String)
            : [];

    } catch (error) {
        console.warn("Không đọc được sách yêu thích:", error);
        favoriteBooks = [];
    }
}

function saveFavorites() {
    try {
        localStorage.setItem(
            FAVORITE_KEY,
            JSON.stringify(favoriteBooks)
        );
    } catch (error) {
        console.warn("Không lưu được sách yêu thích:", error);
    }
}

function isFavorite(id) {
    return favoriteBooks.includes(String(id));
}

function toggleFavorite(id) {
    id = String(id);

    if (isFavorite(id)) {
        favoriteBooks = favoriteBooks.filter(
            item => item !== id
        );
    } else {
        favoriteBooks.push(id);
    }

    saveFavorites();
    renderBooks(filteredBooks);
    renderFeaturedBooks();
    renderAuthors();

    // Cập nhật trạng thái trong modal
    if (bookModal && !bookModal.hidden) {
        const currentTitle = modalContent?.querySelector("h2");
        const currentBook = books.find(
            book => book.title === currentTitle?.textContent
        );

        if (currentBook) {
            openBookDetail(getBookId(currentBook));
        }
    }
}

/* =====================================================
   6. TÌM SÁCH THEO ID
===================================================== */

function findBookById(id) {
    return books.find(
        book => getBookId(book) === String(id)
    );
}

/* =====================================================
   7. TẢI BOOKS.JSON
===================================================== */

async function loadBooks() {
    try {
        if (bookGrid) {
            bookGrid.innerHTML = `
                <div class="featured-loading">
                    Đang tải dữ liệu sách...
                </div>
            `;
        }

        const response = await fetch(
            "./books.json?v=" + Date.now(),
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error(
                "Không tải được books.json. Mã lỗi: " +
                response.status
            );
        }

        const data = await response.json();

        const bookList = Array.isArray(data)
            ? data
            : data.books;

        if (!Array.isArray(bookList)) {
            throw new Error(
                "Cấu trúc dữ liệu books.json không hợp lệ."
            );
        }

        books = bookList.filter(book =>
            book &&
            book.title &&
            book.id !== undefined
        );

        if (books.length === 0) {
            throw new Error("Không tìm thấy dữ liệu sách.");
        }

        // Khởi tạo dữ liệu ảnh
        if (window.GOCSACH_IMAGES?.initBooks) {
            window.GOCSACH_IMAGES.initBooks(books);
        }

        if (searchInput) searchInput.value = "";
        if (categoryFilter) categoryFilter.value = "all";
        if (publisherFilter) publisherFilter.value = "all";
        if (groupFilter) groupFilter.value = "all";
        if (sortFilter) sortFilter.value = "featured";

        filteredBooks = [...books];

        updateFilterOptions();
        renderBooks(filteredBooks);
        renderFeaturedBooks();
        renderAuthors();

        console.log("Tổng số sách:", books.length);

        // Tải ảnh tác giả
        if (window.GOCSACH_IMAGES?.loadAuthors) {
            window.GOCSACH_IMAGES.loadAuthors();
        }

    } catch (error) {
        console.error("Lỗi tải sách:", error);

        if (bookGrid) {
            bookGrid.innerHTML = `
                <div class="load-error">
                    <h3>Không tải được dữ liệu sách</h3>
                    <p>${escapeHTML(error.message)}</p>
                    <p>Vui lòng kiểm tra file books.json.</p>
                </div>
            `;
        }
    }
}

/* =====================================================
   8. CẬP NHẬT BỘ LỌC
===================================================== */

function updateFilterOptions() {
    if (categoryFilter) {
        const categories = [
            ...new Set(
                books.map(book => book.category).filter(Boolean)
            )
        ].sort((a, b) => a.localeCompare(b, "vi"));

        categoryFilter.innerHTML = `
            <option value="all">Tất cả thể loại</option>
            ${categories.map(category => `
                <option value="${escapeHTML(category)}">
                    ${escapeHTML(category)}
                </option>
            `).join("")}
        `;
    }

    if (publisherFilter) {
        const publishers = [
            ...new Set(
                books.map(book => book.publisher).filter(Boolean)
            )
        ].sort((a, b) => a.localeCompare(b, "vi"));

        publisherFilter.innerHTML = `
            <option value="all">Tất cả nhà xuất bản</option>
            ${publishers.map(publisher => `
                <option value="${escapeHTML(publisher)}">
                    ${escapeHTML(publisher)}
                </option>
            `).join("")}
        `;
    }
}

/* =====================================================
   9. TẠO THẺ SÁCH
===================================================== */

function createBookCard(book) {
    const id = getBookId(book);
    const title = escapeHTML(book.title);
    const author = escapeHTML(book.author || "Đang cập nhật");
    const category = escapeHTML(
        book.category || "Chưa phân loại"
    );
    const publisher = escapeHTML(
        book.publisher || "Đang cập nhật"
    );

    const description = escapeHTML(
        getBookDescription(book)
    );

    const cover = escapeHTML(getBookCover(book));
    const rating = Number(book.rating) || 0;
    const favorite = isFavorite(id);

    return `
        <article class="book-card">
            <div class="book-cover">
                ${
                    cover
                    ? `
                        <img
                            data-book-id="${escapeHTML(id)}"
                            src="${cover}"
                            alt="Bìa sách ${title}"
                            loading="lazy"
                        >
                    `
                    : `
                        <div class="book-cover-fallback">
                            <i>📖</i>
                            <strong>${title}</strong>
                            <span>Góc Sách</span>
                        </div>
                    `
                }

                <button
                    class="favorite-btn ${favorite ? "active" : ""}"
                    type="button"
                    data-favorite="${escapeHTML(id)}"
                    aria-label="Yêu thích sách"
                >
                    ${favorite ? "♥" : "♡"}
                </button>
            </div>

            <div class="book-info">
                <span class="book-category">${category}</span>

                <h5>${title}</h5>

                <p class="book-author">
                    Tác giả: ${author}
                </p>

                <p class="book-publisher">
                    NXB: ${publisher}
                </p>

                <p class="book-intro">
                    ${description}
                </p>

                <div class="book-rating">
                    ⭐ ${rating.toFixed(1)}
                </div>

                <button
                    class="detail-button"
                    type="button"
                    data-detail="${escapeHTML(id)}"
                >
                    Xem chi tiết
                </button>
            </div>
        </article>
    `;
}

/* =====================================================
   10. HIỂN THỊ DANH SÁCH SÁCH
===================================================== */

function renderBooks(list = filteredBooks) {
    if (!bookGrid) return;

    if (!list.length) {
        bookGrid.innerHTML = "";

        if (emptyState) emptyState.hidden = false;

        if (resultText) {
            resultText.textContent =
                "Không tìm thấy sách phù hợp.";
        }

        if (resultCount) {
            resultCount.textContent = "0 cuốn sách";
        }

        return;
    }

    if (emptyState) emptyState.hidden = true;

    // Không giới hạn 12 cuốn
    bookGrid.innerHTML = list
        .map(book => createBookCard(book))
        .join("");

    if (resultText) {
        resultText.textContent =
            "Danh sách sách trong Góc Sách";
    }

    if (resultCount) {
        resultCount.textContent =
            `${list.length} cuốn sách`;
    }
}

/* =====================================================
   11. TÌM KIẾM VÀ LỌC SÁCH
===================================================== */

function filterBooks() {
    const keyword = normalizeText(
        searchInput?.value || ""
    );

    const category = categoryFilter?.value || "all";
    const publisher = publisherFilter?.value || "all";
    const group = groupFilter?.value || "all";
    const sort = sortFilter?.value || "featured";

    let result = books.filter(book => {
        const searchContent = normalizeText([
            book.title,
            book.author,
            book.category,
            book.publisher,
            getBookDescription(book),
            book.keywords
        ].join(" "));

        const matchKeyword =
            !keyword || searchContent.includes(keyword);

        const matchCategory =
            category === "all" || book.category === category;

        const matchPublisher =
            publisher === "all" || book.publisher === publisher;

        const matchGroup =
            group === "all" || getBookGroup(book) === group;

        return (
            matchKeyword &&
            matchCategory &&
            matchPublisher &&
            matchGroup
        );
    });

    switch (sort) {
        case "rating":
            result.sort((a, b) =>
                (Number(b.rating) || 0) -
                (Number(a.rating) || 0)
            );
            break;

        case "votes":
            result.sort((a, b) =>
                (Number(b.votes) || 0) -
                (Number(a.votes) || 0)
            );
            break;

        case "title":
        case "az":
            result.sort((a, b) =>
                String(a.title || "").localeCompare(
                    String(b.title || ""),
                    "vi"
                )
            );
            break;

        case "featured":
        default:
            result.sort((a, b) =>
                Number(Boolean(b.featured)) -
                Number(Boolean(a.featured))
            );
            break;
    }

    filteredBooks = result;
    renderBooks(filteredBooks);
}

/* =====================================================
   12. XÓA BỘ LỌC
===================================================== */

function clearFilters() {
    if (searchInput) searchInput.value = "";
    if (categoryFilter) categoryFilter.value = "all";
    if (publisherFilter) publisherFilter.value = "all";
    if (groupFilter) groupFilter.value = "all";
    if (sortFilter) sortFilter.value = "featured";

    filteredBooks = [...books];
    renderBooks(filteredBooks);
}

searchInput?.addEventListener("input", filterBooks);
categoryFilter?.addEventListener("change", filterBooks);
publisherFilter?.addEventListener("change", filterBooks);
groupFilter?.addEventListener("change", filterBooks);
sortFilter?.addEventListener("change", filterBooks);

$("#clearFilters")?.addEventListener("click", clearFilters);

/* =====================================================
   13. XỬ LÝ ẢNH BÌA
   Không tự thay ảnh lỗi bằng khung xanh.
   Để images.js xử lý ảnh chính và ảnh dự phòng.
===================================================== */

function loadBookCovers(root = document) {
    if (!root) return;

    const images = root.querySelectorAll(
        "img[data-book-id]"
    );

    images.forEach(img => {
        const book = findBookById(img.dataset.bookId);

        if (!book) return;

        img.alt = "Bìa sách " + (book.title || "");

        // Không gắn thêm sự kiện lỗi ở đây.
        // images.js sẽ xử lý ảnh lỗi.
    });
}

/* =====================================================
   14. XEM CHI TIẾT SÁCH
===================================================== */

function openBookDetail(id) {
    const book = findBookById(id);

    if (!book) {
        alert("Không tìm thấy thông tin sách.");
        return;
    }

    if (!bookModal || !modalContent) return;

    const title = escapeHTML(book.title);
    const author = escapeHTML(book.author || "Đang cập nhật");
    const category = escapeHTML(
        book.category || "Chưa phân loại"
    );
    const publisher = escapeHTML(
        book.publisher || "Đang cập nhật"
    );
    const cover = escapeHTML(getBookCover(book));

    const introduction = escapeHTML(
        book.shortDescription ||
        book.shortIntro ||
        book.introduction ||
        book.description ||
        "Chưa có nội dung giới thiệu."
    );

    const detailedContent = escapeHTML(
        getBookFullDescription(book)
    );

    const themes = Array.isArray(book.mainThemes)
        ? book.mainThemes
        : Array.isArray(book.keyPoints)
            ? book.keyPoints
            : [];

    const targetReaders = Array.isArray(book.targetReaders)
        ? book.targetReaders
        : Array.isArray(book.suitableFor)
            ? book.suitableFor
            : [];

    const educationalValue = escapeHTML(
        book.educationalValue ||
        "Thông tin đang được cập nhật."
    );

    const review = book.review
        ? `
            <div class="book-detail-section">
                <h5>Nhận xét về tác phẩm</h5>
                <p>${escapeHTML(book.review)}</p>
            </div>
        `
        : "";

    modalContent.innerHTML = `
        <div class="book-detail-layout">
            <div class="book-detail-cover">
                ${
                    cover
                    ? `
                        <img
                            data-book-id="${escapeHTML(id)}"
                            src="${cover}"
                            alt="Bìa sách ${title}"
                        >
                    `
                    : `
                        <div class="book-cover-fallback">
                            <i>📖</i>
                            <strong>${title}</strong>
                            <span>Góc Sách</span>
                        </div>
                    `
                }
            </div>

            <div class="book-detail-content">
                <span class="book-category">${category}</span>

                <h2>${title}</h2>

                <div class="book-detail-meta">
                    <p><strong>Tác giả:</strong> ${author}</p>
                    <p><strong>Nhà xuất bản:</strong> ${publisher}</p>
                    <p><strong>Năm xuất bản:</strong>
                        ${escapeHTML(getBookYear(book))}
                    </p>
                    <p><strong>Số trang:</strong>
                        ${escapeHTML(book.pages || "Đang cập nhật")}
                    </p>
                    <p><strong>Ngôn ngữ:</strong>
                        ${escapeHTML(book.language || "Đang cập nhật")}
                    </p>
                    <p><strong>Đánh giá:</strong>
                        ★ ${Number(book.rating || 0).toFixed(1)}
                    </p>
                </div>

                <div class="book-detail-section">
                    <h5>Giới thiệu tác phẩm</h5>
                    <p>${introduction}</p>
                </div>

                <div class="book-detail-section">
                    <h5>Nội dung chi tiết</h5>
                    <p>${detailedContent}</p>
                </div>

                <div class="book-detail-section">
                    <h5>Chủ đề chính</h5>
                    <div class="detail-inline">
                        ${
                            themes.length
                            ? themes.map(item =>
                                escapeHTML(item)
                            ).join(" | ")
                            : "Thông tin đang được cập nhật."
                        }
                    </div>
                </div>

                <div class="book-detail-section">
                    <h5>Giá trị của tác phẩm</h5>
                    <p>${educationalValue}</p>
                </div>

                <div class="book-detail-section">
                    <h5>Đối tượng độc giả</h5>
                    <ul class="book-detail-list">
                        ${
                            targetReaders.length
                            ? targetReaders.map(item => `
                                <li>${escapeHTML(item)}</li>
                            `).join("")
                            : "<li>Dành cho độc giả quan tâm đến tác phẩm.</li>"
                        }
                    </ul>
                </div>

                ${review}

                <button
                    type="button"
                    class="favorite-button ${isFavorite(id) ? "active" : ""}"
                    data-favorite="${escapeHTML(id)}"
                >
                    ${
                        isFavorite(id)
                        ? "♥ Đã yêu thích"
                        : "♡ Thêm vào yêu thích"
                    }
                </button>
            </div>
        </div>
    `;

    bookModal.hidden = false;
    bookModal.classList.add("show");
    bookModal.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    loadBookCovers(modalContent);
}

/* =====================================================
   15. ĐÓNG CHI TIẾT SÁCH
===================================================== */

function closeBookDetail() {
    if (!bookModal) return;

    bookModal.classList.remove("show");
    bookModal.hidden = true;

    bookModal.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
}

/* =====================================================
   16. SÁCH NỔI BẬT
===================================================== */

function getFeaturedBooks() {
    const markedBooks = books.filter(
        book => book.featured === true
    );

    if (markedBooks.length > 0) {
        return markedBooks;
    }

    return [...books]
        .sort((a, b) =>
            (Number(b.rating) || 0) -
            (Number(a.rating) || 0)
        )
        .slice(0, 8);
}

function createFeaturedCard(book) {
    const id = getBookId(book);
    const title = escapeHTML(book.title);
    const author = escapeHTML(
        book.author || "Đang cập nhật"
    );

    const cover = escapeHTML(getBookCover(book));
    const description = escapeHTML(
        getBookDescription(book)
    );

    return `
        <article class="featured-card">
            <div class="featured-cover">
                ${
                    cover
                    ? `
                        <img
                            data-book-id="${escapeHTML(id)}"
                            src="${cover}"
                            alt="Bìa sách ${title}"
                            loading="lazy"
                        >
                    `
                    : `
                        <div class="book-cover-fallback">
                            <i>📖</i>
                            <strong>${title}</strong>
                            <span>Góc Sách</span>
                        </div>
                    `
                }
            </div>

            <div class="featured-info">
                <h3>${title}</h3>
                <p>Tác giả: ${author}</p>

                <p class="featured-rating">
                    ★ ${Number(book.rating || 0).toFixed(1)}
                </p>

                <p class="featured-description">
                    ${description}
                </p>

                <button
                    class="featured-detail"
                    type="button"
                    data-detail="${escapeHTML(id)}"
                >
                    Xem chi tiết
                </button>
            </div>
        </article>
    `;
}

function renderFeaturedBooks() {
    if (!featuredTrack) return;

    const featured = getFeaturedBooks();

    if (!featured.length) {
        featuredTrack.innerHTML = `
            <p class="featured-loading">
                Chưa có sách nổi bật.
            </p>
        `;

        if (featuredPagination) {
            featuredPagination.innerHTML = "";
        }

        return;
    }

    featuredTrack.innerHTML = featured.map(book => `
        <div class="featured-slide">
            ${createFeaturedCard(book)}
        </div>
    `).join("");

    currentFeaturedIndex = 0;

    loadBookCovers(featuredTrack);
    updateFeaturedCarousel();
    renderFeaturedPagination(featured.length);
}

/* =====================================================
   17. ĐIỀU KHIỂN SÁCH NỔI BẬT
===================================================== */

function updateFeaturedCarousel() {
    if (!featuredTrack) return;

    const slides = featuredTrack.querySelectorAll(
        ".featured-slide"
    );

    if (!slides.length) return;

    const slideWidth =
        slides[0].getBoundingClientRect().width;

    featuredTrack.style.transform =
        `translateX(-${currentFeaturedIndex * slideWidth}px)`;

    updateFeaturedDots();
}

function moveFeatured(direction) {
    const slides = featuredTrack?.querySelectorAll(
        ".featured-slide"
    );

    if (!slides || slides.length <= 1) return;

    currentFeaturedIndex += direction;

    if (currentFeaturedIndex < 0) {
        currentFeaturedIndex = slides.length - 1;
    }

    if (currentFeaturedIndex >= slides.length) {
        currentFeaturedIndex = 0;
    }

    updateFeaturedCarousel();
}

function renderFeaturedPagination(total) {
    if (!featuredPagination) return;

    featuredPagination.innerHTML = Array.from(
        { length: total },
        (_, index) => `
            <button
                type="button"
                class="featured-dot ${
                    index === currentFeaturedIndex ? "active" : ""
                }"
                data-featured-index="${index}"
                aria-label="Chuyển đến sách nổi bật ${index + 1}"
            ></button>
        `
    ).join("");
}

function updateFeaturedDots() {
    if (!featuredPagination) return;

    featuredPagination
        .querySelectorAll("[data-featured-index]")
        .forEach(button => {
            const index = Number(
                button.dataset.featuredIndex
            );

            button.classList.toggle(
                "active",
                index === currentFeaturedIndex
            );
        });
}

$("#featuredPrev")?.addEventListener(
    "click",
    () => moveFeatured(-1)
);

$("#featuredNext")?.addEventListener(
    "click",
    () => moveFeatured(1)
);

featuredPagination?.addEventListener("click", event => {
    const button = event.target.closest(
        "[data-featured-index]"
    );

    if (!button) return;

    currentFeaturedIndex = Number(
        button.dataset.featuredIndex
    );

    updateFeaturedCarousel();
});

window.addEventListener(
    "resize",
    updateFeaturedCarousel
);

/* =====================================================
   23. LẤY DANH SÁCH TÁC GIẢ
===================================================== */
function getAuthors() {
    const authorMap = new Map();

    books.forEach(book => {

        if (!book.author) return;

        const names = String(book.author)
            .replace(/\s+cộng\s+sự/gi, "")
            .split(/\s*,\s*|\s+và\s+/)
            .map(name => name.trim())
            .filter(Boolean);

        names.forEach(name => {

            if (!authorMap.has(name)) {
                authorMap.set(name, {
                    name: name,
                    group: book.authorGroup || "Khác",
                    books: [],
                    totalVotes: 0,
                    totalRatingPoints: 0
                });
            }

            const author = authorMap.get(name);

            const alreadyAdded = author.books.some(
                item => String(item.id) === String(book.id)
            );

            if (alreadyAdded) return;

            author.books.push(book);

            const votes = Math.max(
                0,
                Number(book.votes) || 0
            );

            const rating = Math.max(
                0,
                Number(book.rating) || 0
            );

            author.totalVotes += votes;

            author.totalRatingPoints += rating * votes;

        });

    });

    return [...authorMap.values()].map(author => ({

        ...author,

        bookCount: author.books.length,

        averageRating: author.totalVotes > 0
            ? author.totalRatingPoints / author.totalVotes
            : 0,

        // Số lượt yêu thích được tính từ danh sách yêu thích thực tế
        // đang lưu trong trình duyệt của người dùng.
        totalFavorites: author.books.filter(book =>
            isFavorite(getBookId(book))
        ).length

    }));
}


/* =====================================================
   27. HIỂN THỊ HƯỚNG DẪN ĐÁNH GIÁ
===================================================== */

const authorHelpBtn = document.querySelector("#authorHelpBtn");

const authorHelpPanel = document.querySelector("#authorHelpPanel");

const authorHelpClose = document.querySelector("#authorHelpClose");

authorHelpBtn?.addEventListener("click", function () {

    const isHidden = authorHelpPanel.hidden;

    authorHelpPanel.hidden = !isHidden;

    authorHelpBtn.setAttribute(
        "aria-expanded",
        String(isHidden)
    );

});

authorHelpClose?.addEventListener("click", function () {

    authorHelpPanel.hidden = true;

    authorHelpBtn?.setAttribute(
        "aria-expanded",
        "false"
    );

});
/* =====================================================
   19. TẠO THẺ TÁC GIẢ
===================================================== */
/* =====================================================
   HÀM LẤY CHỮ CÁI ĐẦU TÊN TÁC GIẢ
===================================================== */

function getAuthorInitials(name) {
    if (!name) return "GS";

    return String(name)
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map(word => word.charAt(0).toUpperCase())
        .join("");
}
function createAuthorCard(author, index = 0) {
    const name = escapeHTML(author.name);
    const group = escapeHTML(author.group);
    const initials = escapeHTML(getAuthorInitials(author.name));

    const image =
        author.image ||
        window.GOCSACH_IMAGES?.getAuthor?.(author.name) ||
        "";

    let rankHTML = "";

    if (index === 0) {
        rankHTML = `<span class="author-rank rank-gold">1</span>`;
    } else if (index === 1) {
        rankHTML = `<span class="author-rank rank-silver">2</span>`;
    } else if (index === 2) {
        rankHTML = `<span class="author-rank rank-bronze">3</span>`;
    }

    const imageHTML = image
        ? `
            <img
                src="${escapeHTML(image)}"
                data-author="${name}"
                alt="Ảnh tác giả ${name}"
                loading="lazy"
                onerror="this.replaceWith(Object.assign(document.createElement('div'), {className:'author-avatar-fallback', textContent:'${initials}'}))"
            >
        `
        : `
            <div class="author-avatar-fallback">
                ${initials}
            </div>
        `;

    return `
        <article class="author-card">
            ${rankHTML}

            <div class="author-avatar">
                ${imageHTML}
            </div>

            <div class="author-info">
                <h3>${name}</h3>

                <span class="author-group">
                    ${group}
                </span>

                <div class="author-stat">
                    <p>
                        <span>📚</span>
                        <strong>${author.bookCount}</strong> tác phẩm
                    </p>

                    <p>
                        <span>⭐</span>
                        <strong>${Number(author.averageRating || 0).toFixed(1)} / 5</strong>
                        điểm trung bình
                    </p>

                    <p>
                        <span>📝</span>
                        <strong>${Number(author.totalVotes || 0).toLocaleString("vi-VN")}</strong>
                        lượt đánh giá
                    </p>

                    <p>
                        <span>❤️</span>
                        <strong>${Number(author.totalFavorites || 0).toLocaleString("vi-VN")}</strong>
                        lượt yêu thích
                    </p>
                </div>

                <button
                    type="button"
                    data-author="${name}"
                >
                    📖 Xem tác phẩm
                </button>
            </div>
        </article>
    `;
}

/* =====================================================
   20. HIỂN THỊ VÀ SẮP XẾP TÁC GIẢ
===================================================== */

function renderAuthors() {
    if (!authorGrid) return;

    let authors = getAuthors();

    const selectedGroup = authorGroup?.value || "all";
    const selectedSort = authorSort?.value || "name";

    // Lọc theo nhóm tác giả nhưng vẫn giữ đầy đủ tác giả thuộc nhóm được chọn.
    if (selectedGroup !== "all") {
        authors = authors.filter(author =>
            author.group === selectedGroup
        );
    }

    // Tiêu chí sắp xếp được tính từ dữ liệu sách hiện có.
    switch (selectedSort) {
        case "books":
            authors.sort((a, b) =>
                b.bookCount - a.bookCount ||
                a.name.localeCompare(b.name, "vi")
            );
            break;

        case "votes":
            authors.sort((a, b) =>
                b.totalVotes - a.totalVotes ||
                a.name.localeCompare(b.name, "vi")
            );
            break;

        case "rating":
            authors.sort((a, b) =>
                b.averageRating - a.averageRating ||
                b.totalVotes - a.totalVotes ||
                a.name.localeCompare(b.name, "vi")
            );
            break;

        case "name":
        default:
            authors.sort((a, b) =>
                a.name.localeCompare(b.name, "vi")
            );
            break;
    }

    if (!authors.length) {
        authorGrid.innerHTML = `
            <div class="empty">
                Chưa có thông tin tác giả phù hợp.
            </div>
        `;
    } else {
        authorGrid.innerHTML = authors
            .map((author, index) => createAuthorCard(author, index))
            .join("");
    }

    const count = document.querySelector("#authorResultCount");
    if (count) {
        count.textContent = `Tổng số: ${authors.length} tác giả`;
    }
}

authorGroup?.addEventListener("change", renderAuthors);
authorSort?.addEventListener("change", renderAuthors);

/* =====================================================
   21. XEM TÁC PHẨM CỦA TÁC GIẢ
===================================================== */

function showAuthorBooks(authorName) {
    const author = getAuthors().find(item =>
        item.name === authorName
    );

    if (!author || !modalContent || !bookModal) return;

    const averageRating = Number(author.averageRating || 0).toFixed(1);
    const totalVotes = Number(author.totalVotes || 0).toLocaleString("vi-VN");
    const totalFavorites = Number(author.totalFavorites || 0).toLocaleString("vi-VN");

    modalContent.innerHTML = `
        <div class="author-detail">
            <div class="author-detail-heading">
                <div>
                    <h2>Tác phẩm của ${escapeHTML(author.name)}</h2>
                    <p class="author-detail-group">Nhóm tác giả: ${escapeHTML(author.group)}</p>
                </div>
            </div>

            <div class="author-detail-stats">
                <div class="author-detail-stat">
                    <span class="author-detail-icon">📚</span>
                    <span class="author-detail-label">Số tác phẩm</span>
                    <strong>${author.bookCount}</strong>
                </div>
                <div class="author-detail-stat">
                    <span class="author-detail-icon">⭐</span>
                    <span class="author-detail-label">Điểm trung bình</span>
                    <strong>${averageRating} / 5</strong>
                </div>
                <div class="author-detail-stat">
                    <span class="author-detail-icon">📝</span>
                    <span class="author-detail-label">Lượt đánh giá</span>
                    <strong>${totalVotes}</strong>
                </div>
                <div class="author-detail-stat">
                    <span class="author-detail-icon">❤️</span>
                    <span class="author-detail-label">Lượt yêu thích</span>
                    <strong>${totalFavorites}</strong>
                </div>
            </div>

            <h3 class="author-book-section-title">Các tác phẩm trong Góc Sách</h3>

            <div class="author-book-list">
                ${author.books.map(book => {
                    const bookId = escapeHTML(getBookId(book));
                    const cover = escapeHTML(getBookCover(book));
                    const title = escapeHTML(book.title);
                    const category = escapeHTML(book.category || "Chưa phân loại");
                    const publisher = escapeHTML(book.publisher || "Đang cập nhật");
                    const rating = Number(book.rating || 0).toFixed(1);
                    const description = escapeHTML(
                        book.shortDescription || book.introduction || book.description ||
                        "Thông tin giới thiệu đang được cập nhật."
                    );

                    return `
                        <article class="author-book-item">
                            <div class="author-book-cover">
                                <img
                                    data-book-id="${bookId}"
                                    src="${cover}"
                                    alt="Bìa sách ${title}"
                                    loading="lazy"
                                >
                            </div>

                            <div class="author-book-info">
                                <h4>${title}</h4>
                                <p class="author-book-category">${category}</p>
                                <p class="author-book-publisher">${publisher}</p>
                                <p class="author-book-rating">⭐ ${rating} / 5</p>
                                <p class="author-book-description">${description}</p>

                                <button
                                    class="detail-button"
                                    type="button"
                                    data-detail="${bookId}"
                                >
                                    Xem chi tiết
                                </button>
                            </div>
                        </article>
                    `;
                }).join("")}
            </div>
        </div>
    `;

    bookModal.hidden = false;
    bookModal.classList.add("show");
    bookModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    loadBookCovers(modalContent);
}

/* =====================================================
   22. CẬP NHẬT ẢNH TÁC GIẢ SAU KHI TẢI
===================================================== */

document.addEventListener(
    "gocsach:author-images-ready",
    function () {
        renderAuthors();
    }
);

/* =====================================================
   23. SỰ KIỆN CLICK TOÀN WEBSITE
===================================================== */

document.addEventListener("click", event => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const detailButton = target.closest("[data-detail]");

    if (detailButton) {
        openBookDetail(detailButton.dataset.detail);
        return;
    }

    const favoriteButton = target.closest("[data-favorite]");

    if (favoriteButton) {
        toggleFavorite(favoriteButton.dataset.favorite);
        return;
    }

    const authorButton = target.closest("[data-author]");

    if (authorButton) {
        showAuthorBooks(authorButton.dataset.author);
        return;
    }

    const closeButton = target.closest("[data-close]");

    if (closeButton) {
        closeBookDetail();
        return;
    }

    if (target === bookModal) {
        closeBookDetail();
    }
});

/* =====================================================
   24. ĐÓNG MODAL BẰNG ESC
===================================================== */

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeBookDetail();
    }
});

/* =====================================================
   25. MENU ĐIỆN THOẠI
===================================================== */

const menuButton = $("#menuBtn");
const navigation = $("#nav");

menuButton?.addEventListener("click", () => {
    if (!navigation) return;

    navigation.classList.toggle("active");

    const isOpen =
        navigation.classList.contains("active");

    menuButton.setAttribute(
        "aria-expanded",
        String(isOpen)
    );
});

navigation?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.classList.remove("active");

        menuButton?.setAttribute(
            "aria-expanded",
            "false"
        );
    });
});

/* =====================================================
   26. TÌM KIẾM TRÊN ĐẦU TRANG
===================================================== */

const topSearch = $("#topSearch");
const topSearchInput = $("#topSearchInput");

function searchFromTop() {
    if (!topSearchInput || !searchInput) return;

    searchInput.value = topSearchInput.value;

    filterBooks();

    $("#library")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

topSearch?.addEventListener("submit", event => {
    event.preventDefault();
    searchFromTop();
});

topSearchInput?.addEventListener("input", () => {
    if (topSearchInput.value.trim() === "") {
        if (searchInput) {
            searchInput.value = "";
        }

        filterBooks();
    }
});

/* =====================================================
   27. CẬP NHẬT NĂM CHÂN TRANG
===================================================== */

function updateFooterYear() {
    const currentYear = $("#currentYear");

    if (currentYear) {
        currentYear.textContent =
            new Date().getFullYear();
    }
}

/* =====================================================
   28. KIỂM TRA DỮ LIỆU SÁCH
===================================================== */

function checkDuplicateBooks() {
    const ids = books.map(book =>
        getBookId(book)
    );

    const uniqueIds = new Set(ids);

    if (ids.length !== uniqueIds.size) {
        console.warn("Phát hiện sách có ID trùng nhau.");
        return false;
    }

    return true;
}

/* =====================================================
   29. KIỂM TRA ẢNH BÌA
===================================================== */

function checkBookImages() {
    console.log("===== KIỂM TRA ẢNH BÌA =====");

    books.forEach(book => {
        const cover = getBookCover(book);

        console.log(
            book.title,
            cover ? "Có đường dẫn ảnh" : "Chưa có đường dẫn ảnh"
        );
    });
}

/* =====================================================
   30. KHỞI TẠO WEBSITE
===================================================== */

async function initializeWebsite() {
    console.log("================================");
    console.log("ĐANG KHỞI ĐỘNG WEBSITE GÓC SÁCH");
    console.log("================================");

    loadFavorites();
    updateFooterYear();

    await loadBooks();

    checkDuplicateBooks();
    checkBookImages();

    console.log("Góc Sách đã khởi chạy.");
    console.log("Tổng số sách:", books.length);
    console.log("Số sách đang hiển thị:", filteredBooks.length);
    console.log("Tổng số tác giả:", getAuthors().length);
}

/* =====================================================
   31. CHẠY KHI HTML ĐÃ TẢI XONG
===================================================== */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeWebsite,
        { once: true }
    );
} else {
    initializeWebsite();
}

/* =====================================================
   KẾT THÚC SCRIPT.JS
===================================================== */
