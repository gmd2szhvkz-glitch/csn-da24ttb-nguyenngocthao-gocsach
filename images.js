"use strict";

/* =====================================================
   GOC SACH - QUAN LY ANH SACH VA TAC GIA
   Lay danh sach sach tu Book.json / script.js
   Tim anh bia sach va anh tac gia
   BO SUNG NHIEU LINK ANH DU PHONG
===================================================== */

(function () {

    const manager = window.GOCSACH_IMAGES =
        window.GOCSACH_IMAGES || {};

    manager.books = manager.books || {};
    manager.authors = manager.authors || {};
    manager.initialized = false;
    manager.authorLoading = false;

    let currentBooks = [];

    /* =====================================================
       CHUAN HOA CHUOI
    ===================================================== */

    function normalize(value) {
        return String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, " ")
            .trim();
    }

    function https(url) {
        return String(url || "")
            .replace(/^http:/i, "https:")
            .replace(/&amp;/g, "&");
    }

    /* =====================================================
       DANH SACH ANH BIA SACH DU PHONG
       Neu link dau tien loi se thu link tiep theo.
       Khong can thay doi Book.json.
    ===================================================== */

    const BOOK_IMAGE_BACKUPS = {

       "Truyện Kiều": [
    "https://cdn1.fahasa.com/media/catalog/product/t/r/truyen-kieu_sach-tranh_bia_1.jpg"
],

        "Nhật ký Đặng Thùy Trâm": [
            "https://covers.openlibrary.org/b/title/Last%20Night%20I%20Dreamed%20of%20Peace-L.jpg",
            "https://covers.openlibrary.org/b/title/Nhat%20ky%20Dang%20Thuy%20Tram-L.jpg"
        ],

        "The Pragmatic Programmer": [
            "https://covers.openlibrary.org/b/isbn/9780135957059-L.jpg",
            "https://covers.openlibrary.org/b/isbn/9780201616224-L.jpg",
            "https://books.google.com/books/content?id=PragmaticProgrammer&printsec=frontcover&img=1&zoom=1"
        ],

        "Lá cờ thêu sáu chữ vàng": [
            "https://bizweb.dktcdn.net/thumb/medium/100/576/749/products/la-co-theu-sau-chu-vang-tb-2024.jpg?v=1772187588413"
        ],

"Dế Mèn phiêu lưu ký": [
    "https://bizweb.dktcdn.net/thumb/medium/100/576/749/products/de-men-phieu-luu-ky-ngo-xuan-khoi-tb-2025-05d8cc3766ae4408b8d8468b35a9e94c.jpg?v=1760788337613"
],

"Cho tôi xin một vé đi tuổi thơ": [
   "https://phucvu.thuvientphcm.org.vn/Upload/ImageCover/2022/7/28/9786041004757.jpg"
],
        "Mắt biếc": [
            "https://product.hstatic.net/200000122283/product/8934974178637_30ae94860cfb4a99b53e155fff3916a6_master.jpg"
        ],

        "Góc sân và khoảng trời": [
            "https://nhocmiko.vn/img/Products/goc-san-va-khoang-troi-trang-sang-san-nha-e0-600x600-1.jpg"
        ],

        "Trại Hoa Vắng": [
            "https://phucvu.thuvientphcm.org.vn/Upload/ImageCover/2022/7/29/VN_996.jpg"
        ],

        "Số đỏ": [
            "https://bizweb.dktcdn.net/thumb/medium/100/576/749/products/tu-sach-van-hoc-trong-nha-truong-so-do-tb-2023-f08641b0b2ab495aa70d997b1d518f00.jpg?v=1760788324267"
        ],

        "Đắc nhân tâm": [
            "https://covers.openlibrary.org/b/isbn/9780671027032-L.jpg",
            "https://covers.openlibrary.org/b/isbn/9786045501000-L.jpg"
        ],

        "Tuổi trẻ đáng giá bao nhiêu": [
           "https://bizweb.dktcdn.net/thumb/medium/100/625/048/products/tuoitredanggiabaonhieu01-dce1acf4-c4ca-4986-9241-e5270998adb0-223f6531-0929-44a5-b05a-90e3da5c3e77.jpg?v=1769398095857"
        ],

        "Introduction to Algorithms": [
            "https://covers.openlibrary.org/b/isbn/9780262046305-L.jpg",
            "https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg",
            "https://covers.openlibrary.org/b/isbn/9780262046305-M.jpg"
        ]

    };

    /* =====================================================
       DANH SACH TAC GIA CAN TIM LAI ANH
       Khong dung anh phong canh lam anh chan dung.
    ===================================================== */

    const AUTHORS_NEEDING_REPAIR = [
        "Trần Đăng Khoa",
        "Phùng Quán",
        "Andrew Hunt",
        "Charles E. Leiserson",
        "Eric Matthes",
        "Marijn Haverbeke",
        "Ronald L. Rivest",
        "Rosie Nguyễn",
        "Thomas H. Cormen"
    ];

    /* =====================================================
       LAY DANH SACH LINK DU PHONG THEO TEN SACH
    ===================================================== */

    function getBookBackupList(book) {

        if (!book || !book.title) {
            return [];
        }

        const wanted = normalize(book.title);

        const key = Object.keys(BOOK_IMAGE_BACKUPS).find(title =>
            normalize(title) === wanted
        );

        if (!key) {
            return [];
        }

        return BOOK_IMAGE_BACKUPS[key]
            .map(url => https(url))
            .filter(Boolean);
    }

    /* =====================================================
       THU TAI NHIEU LINK ANH
    ===================================================== */

    async function tryImageList(urls) {

        for (const url of urls) {

            if (!url) {
                continue;
            }

            const valid = await imageLoads(url);

            if (valid) {
                return valid;
            }
        }

        return "";
    }

    /* =====================================================
       ANH DU PHONG KHI KHONG TIM DUOC ANH
    ===================================================== */

    function placeholder(label, kind) {

        const safe = String(label || "Goc Sach")
            .replace(/[<>&"']/g, "");

        const icon = kind === "author" ? "👤" : "📚";

        const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="500"
             height="650"
             viewBox="0 0 500 650">

            <rect width="500" height="650" fill="#edf3f8"/>

            <text x="250" y="280"
                  text-anchor="middle"
                  font-size="76">
                ${icon}
            </text>

            <text x="250" y="360"
                  text-anchor="middle"
                  font-family="Arial"
                  font-size="22"
                  fill="#173b55">
                ${safe}
            </text>

            <text x="250" y="405"
                  text-anchor="middle"
                  font-family="Arial"
                  font-size="17"
                  fill="#557080">
                GOC SACH
            </text>

        </svg>`;

        return "data:image/svg+xml;charset=UTF-8," +
            encodeURIComponent(svg);
    }

    /* =====================================================
       KIEM TRA ANH CO TAI DUOC KHONG
    ===================================================== */

    function imageLoads(url, timeoutMs = 9000) {

        return new Promise(resolve => {

            if (!url) {
                resolve("");
                return;
            }

            const img = new Image();
            let settled = false;

            const finish = value => {

                if (settled) return;

                settled = true;

                clearTimeout(timer);

                img.onload = null;
                img.onerror = null;

                resolve(value);
            };

            const timer = setTimeout(
                () => finish(""),
                timeoutMs
            );

            img.onload = () => finish(url);
            img.onerror = () => finish("");

            img.src = https(url);
        });
    }

    /* =====================================================
       CAP NHAT ANH SACH TREN WEBSITE
    ===================================================== */

    function updateBookImages(id, url) {

        document.querySelectorAll(
            `img[data-book-id="${CSS.escape(String(id))}"]`
        ).forEach(img => {

            img.src = url;
            img.dataset.imageResolved = "true";

        });
    }

    /* =====================================================
       CAP NHAT ANH TAC GIA TREN WEBSITE
    ===================================================== */

    function updateAuthorImages(name, url) {

        document.querySelectorAll("img[data-author]").forEach(img => {

            if (
                normalize(img.dataset.author) === normalize(name)
            ) {
                img.src = url;
            }

        });
    }

    /* =====================================================
       TIM ANH BIA GOOGLE BOOKS
    ===================================================== */

    async function googleBooksCover(book) {

        try {

            const query =
                `intitle:${book.title} inauthor:${book.author}`;

            const endpoint =
                "https://www.googleapis.com/books/v1/volumes?q=" +
                encodeURIComponent(query) +
                "&maxResults=30&printType=books";

            const response = await fetch(endpoint);

            if (!response.ok) return "";

            const data = await response.json();

            const candidates = (data.items || []).map(item => {

                const info = item.volumeInfo || {};

                const title = normalize(info.title || "");
                const wantedTitle = normalize(book.title);

                const titleMatch =
                    title === wantedTitle ||
                    title.includes(wantedTitle) ||
                    wantedTitle.includes(title);

                const authors = (info.authors || []).map(normalize);

                const wantedAuthor = normalize(book.author);

                const authorMatch = authors.some(author =>
                    author.includes(wantedAuthor) ||
                    wantedAuthor.includes(author)
                );

                const links = info.imageLinks || {};

                const cover =
                    links.extraLarge ||
                    links.large ||
                    links.medium ||
                    links.thumbnail ||
                    links.smallThumbnail ||
                    "";

                return {
                    cover: https(cover),
                    titleMatch,
                    authorMatch
                };

            }).filter(item =>
                item.cover &&
                item.titleMatch &&
                item.authorMatch
            );

            for (const item of candidates) {

                const valid = await imageLoads(item.cover);

                if (valid) return valid;
            }

        } catch (error) {

            console.warn(
                "Lỗi tìm ảnh Google Books:",
                book.title,
                error
            );
        }

        return "";
    }


    /* =====================================================
       TIM ANH BIA GOOGLE BOOKS - TIM KIEM MO RONG
    ===================================================== */

    async function googleBooksCoverExtended(book) {

        const searchQueries = [
            `intitle:${book.title}`,
            `"${book.title}"`,
            `${book.title} ${book.author}`
        ];

        for (const query of searchQueries) {

            try {

                const endpoint =
                    "https://www.googleapis.com/books/v1/volumes?q=" +
                    encodeURIComponent(query) +
                    "&maxResults=20&printType=books";

                const response = await fetch(endpoint);

                if (!response.ok) continue;

                const data = await response.json();

                const items = data.items || [];

                for (const item of items) {

                    const info = item.volumeInfo || {};

                    const title = normalize(info.title || "");
                    const wantedTitle = normalize(book.title);

                    const titleMatch =
                        title === wantedTitle ||
                        title.includes(wantedTitle) ||
                        wantedTitle.includes(title);

                    if (!titleMatch) continue;

                    const links = info.imageLinks || {};

                    const candidates = [
                        links.extraLarge,
                        links.large,
                        links.medium,
                        links.thumbnail,
                        links.smallThumbnail
                    ].filter(Boolean);

                    for (const url of candidates) {

                        const valid = await imageLoads(
                            https(url)
                        );

                        if (valid) return valid;
                    }
                }

            } catch (error) {

                console.warn(
                    "Lỗi tìm ảnh Google Books mở rộng:",
                    book.title,
                    error
                );
            }
        }

        return "";
    }

    /* =====================================================
       TIM ANH DU PHONG OPEN LIBRARY
    ===================================================== */

    async function openLibraryCover(book) {

        try {

            const endpoint =
                "https://openlibrary.org/search.json?title=" +
                encodeURIComponent(book.title) +
                "&author=" +
                encodeURIComponent(book.author || "") +
                "&fields=title,author_name,cover_i&limit=30";

            const response = await fetch(endpoint);

            if (!response.ok) return "";

            const data = await response.json();

            const docs = (data.docs || []).filter(doc => {

                const title = normalize(doc.title || "");
                const wantedTitle = normalize(book.title);

                const authors = (doc.author_name || []).map(normalize);
                const wantedAuthor = normalize(book.author || "");

                const titleMatch =
                    title === wantedTitle ||
                    title.includes(wantedTitle) ||
                    wantedTitle.includes(title);

                const authorMatch =
                    !wantedAuthor ||
                    authors.some(author =>
                        author.includes(wantedAuthor) ||
                        wantedAuthor.includes(author)
                    );

                return doc.cover_i && titleMatch && authorMatch;
            });

            for (const doc of docs) {

                const cover =
                    `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;

                const valid = await imageLoads(cover);

                if (valid) return valid;
            }

        } catch (error) {

            console.warn(
                "Lỗi tìm ảnh Open Library:",
                book.title,
                error
            );
        }

        return "";
    }


    /* =====================================================
       TIM ANH OPEN LIBRARY MO RONG
    ===================================================== */

    async function openLibraryCoverExtended(book) {

        const queries = [
            book.title,
            `${book.title} ${book.author || ""}`
        ];

        for (const title of queries) {

            try {

                const endpoint =
                    "https://openlibrary.org/search.json?title=" +
                    encodeURIComponent(title) +
                    "&fields=title,author_name,cover_i&limit=30";

                const response = await fetch(endpoint);

                if (!response.ok) continue;

                const data = await response.json();

                for (const doc of data.docs || []) {

                    if (!doc.cover_i) continue;

                    const foundTitle = normalize(doc.title || "");
                    const wantedTitle = normalize(book.title);

                    if (
                        !foundTitle.includes(wantedTitle) &&
                        !wantedTitle.includes(foundTitle)
                    ) {
                        continue;
                    }

                    const url =
                        `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;

                    const valid = await imageLoads(url);

                    if (valid) return valid;
                }

            } catch (error) {

                console.warn(
                    "Lỗi Open Library mở rộng:",
                    title,
                    error
                );
            }
        }

        return "";
    }


    /* =====================================================
       TIM ANH TAC GIA WIKIPEDIA
    ===================================================== */

    async function wikipediaImage(name, language) {

        try {

            const endpoint =
                `https://${language}.wikipedia.org/w/api.php` +
                "?action=query" +
                "&titles=" + encodeURIComponent(name) +
                "&prop=pageimages" +
                "&piprop=thumbnail" +
                "&pithumbsize=600" +
                "&format=json" +
                "&origin=*";

            const response = await fetch(endpoint);

            if (!response.ok) return "";

            const data = await response.json();

            const pages = Object.values(
                data.query?.pages || {}
            );

            const page = pages.find(item =>
                item &&
                !item.missing &&
                item.thumbnail?.source
            );

            if (!page) return "";

            return await imageLoads(
                https(page.thumbnail.source)
            );

        } catch (error) {

            console.warn(
                "Lỗi Wikipedia:",
                name,
                error
            );

            return "";
        }
    }


    /* =====================================================
       TIM ANH TAC GIA WIKIMEDIA COMMONS
    ===================================================== */

    async function commonsAuthorImage(name) {

        try {

            const query =
                `"${name}" portrait OR photograph`;

            const endpoint =
                "https://commons.wikimedia.org/w/api.php" +
                "?action=query" +
                "&generator=search" +
                "&gsrsearch=" + encodeURIComponent(query) +
                "&gsrnamespace=6" +
                "&gsrlimit=20" +
                "&prop=imageinfo" +
                "&iiprop=url" +
                "&iiurlwidth=600" +
                "&format=json" +
                "&origin=*";

            const response = await fetch(endpoint);

            if (!response.ok) return "";

            const data = await response.json();

            const pages = Object.values(
                data.query?.pages || {}
            );

            const target = normalize(name);

            const candidates = pages.map(page => {

                const title = normalize(page.title || "");

                const match =
                    title.includes(target) ||
                    target.split(" ").every(word =>
                        title.includes(word)
                    );

                return {
                    url:
                        page.imageinfo?.[0]?.thumburl ||
                        page.imageinfo?.[0]?.url ||
                        "",
                    match
                };

            }).filter(item =>
                item.url && item.match
            );

            for (const item of candidates) {

                const valid = await imageLoads(item.url);

                if (valid) return valid;
            }

        } catch (error) {

            console.warn(
                "Lỗi Wikimedia:",
                name,
                error
            );
        }

        return "";
    }


    /* =====================================================
       TIM ANH TAC GIA BANG WIKIPEDIA SEARCH
       Tim nhieu ten trang khac nhau
    ===================================================== */

    async function wikipediaSearchAuthor(name, language) {

        const searchNames = [
            name,
            `${name} author`,
            `${name} writer`,
            `${name} programmer`
        ];

        for (const searchName of searchNames) {

            try {

                const endpoint =
                    `https://${language}.wikipedia.org/w/api.php` +
                    "?action=query" +
                    "&generator=search" +
                    "&gsrsearch=" + encodeURIComponent(searchName) +
                    "&gsrlimit=10" +
                    "&prop=pageimages" +
                    "&piprop=thumbnail" +
                    "&pithumbsize=600" +
                    "&format=json" +
                    "&origin=*";

                const response = await fetch(endpoint);

                if (!response.ok) continue;

                const data = await response.json();

                const pages = Object.values(
                    data.query?.pages || {}
                );

                for (const page of pages) {

                    if (!page.thumbnail?.source) continue;

                    const title = normalize(page.title || "");
                    const wanted = normalize(name);

                    const matched =
                        title.includes(wanted) ||
                        wanted.includes(title);

                    if (!matched) continue;

                    const valid = await imageLoads(
                        page.thumbnail.source
                    );

                    if (valid) return valid;
                }

            } catch (error) {

                console.warn(
                    "Lỗi tìm kiếm Wikipedia:",
                    searchName,
                    error
                );
            }
        }

        return "";
    }


    /* =====================================================
       XU LY ANH MOI CUON SACH
       Uu tien anh hien tai, sau do thu cac nguon du phong
    ===================================================== */

    async function resolveBook(book) {

        if (!book || book.id === undefined) return;

        const id = String(book.id);

        const record = manager.books[id] ||
            (manager.books[id] = {
                primary: "",
                backup: "",
                title: book.title || "Sách",
                loading: false,
                checked: false
            });

        if (record.loading || record.checked) return;

        record.loading = true;

        let cover = "";

        /* 1. Kiem tra anh hien tai trong Book.json */

        if (book.cover) {
            cover = await imageLoads(book.cover);
        }

        /* 2. Thu Google Books */

        if (!cover) {
            cover = await googleBooksCover(book);
        }

        /* 3. Thu Google Books mo rong */

        if (!cover) {
            cover = await googleBooksCoverExtended(book);
        }

        /* 4. Thu Open Library */

        if (!cover) {
            cover = await openLibraryCover(book);
        }

        /* 5. Thu Open Library mo rong */

        if (!cover) {
            cover = await openLibraryCoverExtended(book);
        }

        /* 6. Thu danh sach link anh du phong */

        if (!cover) {

            const backupLinks = getBookBackupList(book);

            cover = await tryImageList(backupLinks);
        }

        /* 7. Neu tat ca nguon deu loi moi dung placeholder */

        record.primary =
            cover || placeholder(book.title, "book");

        record.backup = record.primary;

        record.loading = false;
        record.checked = true;

        updateBookImages(id, record.primary);

        console.log(
            cover
                ? "Đã tìm được ảnh sách:"
                : "Chưa tìm được ảnh sách:",
            book.title
        );
    }


    /* =====================================================
       TIM ANH TAC GIA
       Uu tien Wikipedia tieng Viet va tieng Anh
    ===================================================== */

    async function resolveAuthor(name) {

        if (!name) return;

        if (manager.authors[name]) return;

        let image = "";

        /* 1. Wikipedia tieng Viet */

        image = await wikipediaImage(name, "vi");

        /* 2. Wikipedia tieng Anh */

        if (!image) {
            image = await wikipediaImage(name, "en");
        }

        /* 3. Tim kiem Wikipedia tieng Viet */

        if (!image) {
            image = await wikipediaSearchAuthor(name, "vi");
        }

        /* 4. Tim kiem Wikipedia tieng Anh */

        if (!image) {
            image = await wikipediaSearchAuthor(name, "en");
        }

        /* 5. Wikimedia Commons */

        if (!image) {
            image = await commonsAuthorImage(name);
        }
if (normalize(name) === normalize("Andrew Hunt")) {
    image = "https://upload.wikimedia.org/wikipedia/commons/b/bc/Andy_Hunt_programmer.jpg";
}
if (normalize(name) === normalize("Đặng Thùy Trâm")) {
    image = "https://vanhoavaphattrien.vn/uploads/images/blog/photongbientap/2023/01/30/b1adq1-1675041071.jpg";
}

// Ảnh Eric Matthes
if (normalize(name) === normalize("Eric Matthes")) {
    image = "https://pycon-assets.s3.amazonaws.com/2024/media/speaker_photos/63.jpg.256x256_q85.png";
}

// Ảnh Nguyễn Huy Tưởng
if (normalize(name) === normalize("Nguyễn Huy Tưởng")) {
    image = "https://nguonluc.com.vn/uploads/images/2022/05/06/huytuongcustom-1651797810.jpg";
}
// Ảnh Phùng Quán
if (normalize(name) === normalize("Phùng Quán")) {
    image = "https://baotangvanhoc.vn/wp-content/uploads/2022/09/Phung-Quan.jpg";
}
// Ảnh Rosie Nguyễn
if (normalize(name) === normalize("Rosie Nguyễn")) {
    image = "https://bizweb.dktcdn.net/100/363/455/articles/a-nh-chu-p-ma-n-hi-nh-2023-10-13-lu-c-14-58-00.png?v=1697183930690";
}
// Ảnh Thomas H. Cormen
if (normalize(name) === normalize("Thomas H. Cormen")) {
    image = "https://digitalcommons.dartmouth.edu/facoa_images/1007/preview.jpg";
}

// Ảnh Trần Đăng Khoa
if (normalize(name) === normalize("Trần Đăng Khoa")) {
    image = "https://baotangvanhoc.vn/wp-content/uploads/2022/02/Tran-Dang-Khoa-349x500.png";
}

// Ảnh Marijn Haverbeke
if (normalize(name) === normalize("Marijn Haverbeke")) {
    image = "https://liu.se/dfsmedia/dd35e243dfb7406993c1815aaf88a675/103376-50115/fredrik-heintz-2023-liu-8969";
}

        manager.authors[name] =
            image || placeholder(name, "author");

        updateAuthorImages(
            name,
            manager.authors[name]
        );

        console.log(
            image
                ? "Đã tìm được ảnh tác giả:"
                : "Chưa tìm được ảnh tác giả:",
            name
        );
    }
        /* =====================================================
       LAY ANH BIA SACH
    ===================================================== */

    manager.getBook = function(book) {

        if (!book) {
            return placeholder("Sách", "book");
        }

        const id = String(book.id);

        const record = manager.books[id];

        return (
            record?.primary ||
            book.cover ||
            placeholder(book.title, "book")
        );
    };


    /* =====================================================
       LAY ANH TAC GIA
    ===================================================== */

    manager.getAuthor = function(name) {

        const author = String(name || "");

        return (
            manager.authors[author] ||
            placeholder(author || "Tác giả", "author")
        );
    };


    /* =====================================================
       KHOI TAO DANH SACH SACH
    ===================================================== */

    manager.initBooks = function(list) {

        if (!Array.isArray(list)) {
            console.error("Danh sách sách không hợp lệ.");
            return;
        }

        currentBooks = list;

        list.forEach(book => {

            const id = String(book.id);

            const oldRecord = manager.books[id];

            manager.books[id] = {
                primary: oldRecord?.primary || https(book.cover || ""),
                backup: oldRecord?.backup || "",
                title: book.title || "Sách",
                loading: false,
                checked: false
            };

        });

        manager.loadBooks();
    };


    /* =====================================================
       TAI ANH CHO TAT CA SACH
    ===================================================== */

    manager.loadBooks = async function() {

        for (const book of currentBooks) {

            await resolveBook(book);

        }

        document.dispatchEvent(
            new CustomEvent("gocsach:book-images-ready")
        );

        console.log(
            "Đã xử lý ảnh cho",
            currentBooks.length,
            "cuốn sách."
        );
    };


    /* =====================================================
       TACH TEN TAC GIA
       Ho tro nhieu tac gia trong cung mot truong author
    ===================================================== */

    function getAuthorNames() {

        const names = [];

        currentBooks.forEach(book => {

            const authorText = String(book.author || "");

            const parts = authorText
                .split(/\s*(?:,|;|\s+và\s+|\s+and\s+)\s*/i)
                .map(name => name.trim())
                .filter(Boolean);

            parts.forEach(name => {

                if (!names.some(item =>
                    normalize(item) === normalize(name)
                )) {
                    names.push(name);
                }

            });

        });

        AUTHORS_NEEDING_REPAIR.forEach(name => {

            if (!names.some(item =>
                normalize(item) === normalize(name)
            )) {
                names.push(name);
            }

        });

        return names;
    }


    /* =====================================================
       TAI ANH TAC GIA
    ===================================================== */

    manager.loadAuthors = async function() {

        if (manager.authorLoading) return;

        manager.authorLoading = true;

        const authorNames = getAuthorNames();

        for (const name of authorNames) {

            await resolveAuthor(name);

            await new Promise(resolve =>
                setTimeout(resolve, 300)
            );

        }

        manager.authorLoading = false;

        document.dispatchEvent(
            new CustomEvent("gocsach:author-images-ready")
        );

        if (typeof window.renderAuthors === "function") {
            window.renderAuthors();
        }

        console.log(
            "Đã xử lý ảnh cho",
            authorNames.length,
            "tác giả."
        );
    };


    /* =====================================================
       TU DONG NHAN DU LIEU TU WEBSITE
    ===================================================== */

    async function startImageManager() {

        if (manager.initialized) return;

        manager.initialized = true;

        let books = [];

        /*
         * Uu tien du lieu sach ma script.js da tai.
         * Neu chua co, thu lay tu Book.json.
         */

        if (
            Array.isArray(window.books) &&
            window.books.length
        ) {
            books = window.books;
        }

        if (
            !books.length &&
            Array.isArray(window.BOOKS) &&
            window.BOOKS.length
        ) {
            books = window.BOOKS;
        }

        if (!books.length) {

            try {

                const response = await fetch("Book.json");

                if (response.ok) {

                    const data = await response.json();

                    books = Array.isArray(data)
                        ? data
                        : (
                            data.books ||
                            data.data ||
                            []
                        );
                }

            } catch (error) {

                console.warn(
                    "Không đọc được Book.json:",
                    error
                );
            }
        }

        if (!books.length) {

            console.error(
                "Không tìm thấy dữ liệu sách. Kiểm tra Book.json và script.js."
            );

            manager.initialized = false;

            return;
        }

        manager.initBooks(books);

        await manager.loadAuthors();
    }


    /* =====================================================
       XU LY KHI ANH SACH BI LOI
       Thu link du phong truoc khi hien placeholder
    ===================================================== */

    document.addEventListener("error", async function(event) {

        const img = event.target;

        if (!img || img.tagName !== "IMG") return;

        if (img.dataset.bookId) {

            const id = String(img.dataset.bookId);

            const bookRecord = manager.books[id];

            if (!bookRecord) return;

            if (img.dataset.fallbackTried === "true") {
                return;
            }

            img.dataset.fallbackTried = "true";

            const book = currentBooks.find(item =>
                String(item.id) === id
            );

            if (book) {

                const backupLinks = getBookBackupList(book);

                const valid = await tryImageList(backupLinks);

                if (valid) {

                    bookRecord.primary = valid;

                    updateBookImages(id, valid);

                    return;
                }
            }

            img.onerror = null;

            img.src = placeholder(
                bookRecord.title,
                "book"
            );

            return;
        }

        /* Xu ly anh tac gia bi loi */

        if (img.dataset.author) {

            const authorName = img.dataset.author;

            if (img.dataset.authorFallbackTried === "true") {
                return;
            }

            img.dataset.authorFallbackTried = "true";

            const valid =
                await wikipediaImage(authorName, "en") ||
                await commonsAuthorImage(authorName);

            if (valid) {

                manager.authors[authorName] = valid;

                updateAuthorImages(
                    authorName,
                    valid
                );

                return;
            }

            img.onerror = null;

            img.src = placeholder(
                authorName,
                "author"
            );
        }

    }, true);


    /* =====================================================
       HAM TAI LAI ANH SACH KHI CAN
    ===================================================== */

    manager.reloadBooks = async function() {

        if (!currentBooks.length) {
            console.warn("Chưa có dữ liệu sách để tải lại.");
            return;
        }

        for (const book of currentBooks) {

            const id = String(book.id);

            if (manager.books[id]) {
                manager.books[id].checked = false;
                manager.books[id].loading = false;
            }

            await resolveBook(book);
        }

        console.log("Đã tải lại ảnh sách.");
    };


    /* =====================================================
       HAM TAI LAI ANH TAC GIA KHI CAN
    ===================================================== */

    manager.reloadAuthors = async function() {

        manager.authors = {};

        manager.authorLoading = false;

        await manager.loadAuthors();

        console.log("Đã tải lại ảnh tác giả.");
    };


    /* =====================================================
       KIEM TRA TRANG THAI ANH
    ===================================================== */

    manager.getStatus = function() {

        const totalBooks = currentBooks.length;

        const loadedBooks = Object.values(manager.books)
            .filter(item =>
                item.primary &&
                !item.primary.startsWith("data:image/svg+xml")
            ).length;

        const totalAuthors = Object.keys(manager.authors).length;

        const loadedAuthors = Object.values(manager.authors)
            .filter(url =>
                url &&
                !url.startsWith("data:image/svg+xml")
            ).length;

        return {
            totalBooks,
            loadedBooks,
            totalAuthors,
            loadedAuthors
        };
    };


    /* =====================================================
       KHOI DONG IMAGE MANAGER
    ===================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            startImageManager
        );

    } else {

        startImageManager();

    }

})();