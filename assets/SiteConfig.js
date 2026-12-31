const WindowBaseUrl = window.location.origin;
// const WindowBaseUrl = window.location.origin + "/metodlangus.github.io/";

// Module-scoped variable to track if this is a Relive page
let isRelive = false;

/**
 * Get initial photo configuration based on BLOG_CONTEXT
 */
function getInitialPhotoConfig() {
    const reliveFlag = window.BLOG_CONTEXT?.isRelive === true;
    isRelive = reliveFlag; // update module-scoped variable

    return {
        initPhotos: 1, // default range of photos shown in slideshows and posts
    };
}

// Initialize photo configuration
const { initPhotos } = getInitialPhotoConfig();
const initMapPhotos = isRelive ? 0 : -2; // default map photo range depending on Relive

// Utility function to run a function if the object is defined
function runIfDefined(obj, fn) {
    if (obj && typeof fn === 'function') {
        fn();
    }
}

document.addEventListener('DOMContentLoaded', () => {

    // Lightbox
    runIfDefined(window.MyLightboxModule, () => {
        MyLightboxModule.init({
            useLightbox: true,
            selector: 'img',
            container: null,
            perfSlowMs: 500,
            perfVerySlowMs: 1000
        });
    });

    // Memory Map
    runIfDefined(window.MyMemoryMapModule, () => {
        auth.onAuthStateChanged(user => {
            const isPrivileged = hasPrivilegedAccess(user);
            const overlay = document.getElementById("authOverlay");
            if (overlay) {
                if (isPrivileged) {
                    console.log(
                        user
                            ? "User signed in:"
                            : "Admin mode unlocked",
                        user?.displayName || user?.email || ""
                    );

                    overlay.style.display = "none";
                } else {
                    console.log("User not signed in");
                    overlay.style.display = "flex";
                }
            }

            // Destroy previous map safely
            if (MyMemoryMapModule.getMap()) {
                MyMemoryMapModule.destroy();
            }

            // Re-initialize the module with current privileged status
            MyMemoryMapModule.init({
                mapId: 'map',
                baseUrl: WindowBaseUrl,
                initPhotosValue: initMapPhotos,
                isRelive: isRelive,
                enableRelive: true,
                isSignedIn: isPrivileged,
                enableViewportGallery: true,
                viewportGalleryPhotosPerPacket: 50
            });
        });

        document.getElementById('applyFilters')?.click();
    });

    // Map
    runIfDefined(window.MyMapModule, () => {
        let mapInitialized = false;

        auth.onAuthStateChanged(user => {
            if (!mapInitialized) {
                mapInitialized = true;
                const isPrivileged = hasPrivilegedAccess(user);
                MyMapModule.init({
                    usePostTitle: false,
                    trackColour: 'orange',
                    isRelive: isRelive,
                    isSignedIn: isPrivileged
                });
                console.log("MyMapModule initialized. Privileged access:", isPrivileged);
            }
        });
    });

    // Peak List
    runIfDefined(window.PeakListModule, () => {
        PeakListModule.init({
            WindowBaseUrl: WindowBaseUrl,
            isRelive: isRelive,
            isYearRecap: Boolean(window.yearRecapPeakListData),
            yearRecapData: window.yearRecapPeakListData
        }); 
    });

    // Slideshow
    runIfDefined(window.MySlideshowModule, () => {
        // Decide trackPhotoListUrl based on isRelive
        const trackPhotoListUrl = isRelive
          ? "https://metodlangus.github.io/extracted_relive_photos_with_gps_data.txt"
          : "https://metodlangus.github.io/extracted_photos_with_gps_data.txt";

        MySlideshowModule.init({
            initSpeed: 3,
            maxSpeed: 10,
            minSpeed: 1.75,
            stepSpeed: 0.25,
            initQuality: 4,
            SLIDESHOW_HIDDEN: true,
            SLIDESHOW_VISIBLE: false,
            randomizeImages: true,
            defaultImgSrc_png: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEicpyIovkBboaA3DOVcPNZQQ47-GSa5AidzIeUbL2N8iue6yM1XIxd0BL5W8e2ty7ntqz4K8ovfmT7DV1c3_NXVFWWDLeKYMpbD_C1wK1qh4Y1zGLh_tHUi5d1pHtDxxQKunZLAkL3ibt5gjhI3KQX9cHtQMn0m9liFgtLc00VQH4YHc5I6aAO-mw84w8Q/s600/end_cover_photo.png",
            defaultImgSrc: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiU8RYSJ0I45O63GlKYXw5-U_r7GwP48_st9F1LG7_Z3STuILVQxMO4qLgzP_wxg0v_77s-YwidwwZQIDS1K6SUmY-W3QMwcIyEvt28cLalvCVQu4qWTQIm-B_FvgEmCCe6ydGld4fQgMMd2xNdqMMFtuHgeVXB4gRPco3XP90OOKHpf6HyZ6AeEZqNJQo/s1600/IMG20241101141924.jpg",
            doubleClickThreshold: 300,
            WindowBaseUrl: WindowBaseUrl,
            isRelive: isRelive,
            isSignedIn: false, // initial (will update later)
            trackPlayer: true, // enable track player features
            trackPhotoListUrl: trackPhotoListUrl,
            trackPlayDuration: 90,  // seconds for full track at speed 1×
            trackGroupDist: 250,    // metres — max track-distance to keep photos in one group
            trackPhotoWindowBeforeMinutes: 60, // minutes before track start
            trackPhotoWindowAfterMinutes: 60,  // minutes after track end
        });

        // React to auth changes
        auth.onAuthStateChanged(user => {
            const isPrivileged = hasPrivilegedAccess(user);
            window.isSignedIn = isPrivileged;

            window.updateTrackButtonsAuth?.(isPrivileged);
        });
    });

    // Random Photo
    runIfDefined(window.MyRandomPhoto, () => {
        MyRandomPhoto.init({
            WindowBaseUrl: WindowBaseUrl,
            initPhotos: initPhotos,
            isRelive: isRelive
        });
    });

    // Post Container
    runIfDefined(window.MyPostContainerModule, () => {
        const initializePostContainer = () => {
            MyPostContainerModule.init({
                WindowBaseUrl: WindowBaseUrl,
                isRelive: isRelive
            });
        };

        if (document.querySelector('[data-auth-required-content]')) {
            let initialized = false;
            if (typeof window.onAuthStateChanged === 'function') {
                window.onAuthStateChanged(user => {
                    if (!initialized && hasPrivilegedAccess(user)) {
                        initialized = true;
                        initializePostContainer();
                    }
                });
            } else {
                console.error('Firebase authentication is unavailable; explore posts were not initialized.');
            }
        } else {
            initializePostContainer();
        }
    });

    // Gallery
    runIfDefined(window.GalleryModule, () => {
        GalleryModule.init({
            WindowBaseUrl: WindowBaseUrl,
            randomizeImages: true,
            initPhotos: initPhotos,
            isRelive: isRelive
        });
    });

    // Slideshow filters
    runIfDefined(window.FilterSlideshowModule, () => {
        const isYearRecapPage = document.body.hasAttribute('data-year-recap');
        const recapYear = document.body.dataset.yearRecapYear;
        FilterSlideshowModule.init({
            initPhotos: isYearRecapPage ? 0 : initPhotos,
            photosStorageKey: isYearRecapPage
                ? `yearRecapPhotosSliderValue-${recapYear}`
                : 'photosSliderValue',
            isRelive: isRelive
        });
    });

    // Fit text on 404 page
    runIfDefined(window.FitTextModule, () => {
        FitTextModule.init();
    });

    // Links page
    runIfDefined(window.UsefulLinksModule, () => {
        UsefulLinksModule.init({
              containerId: 'useful-links-container',
              mapOverlayId: 'mapOverlay',
              mapFrameId: 'mapOverlayFrame',
              mapPageUrl: 'https://metodlangus.github.io/mattia-adventures-map.html',
              mapTriggerUrl: 'https://mattia-furlan.github.io/mont/escursioni/introduzione/'
          });
    });
    
    // Popular posts
    runIfDefined(window.PopularPostsModule, () => {
        PopularPostsModule.init({
              WindowBaseUrl: WindowBaseUrl,
              maxPosts: 3
          });
    });

    // Mattia Map (Leaflet-based adventure map)
    runIfDefined(window.MattiaMapScriptModule, () => {
        MattiaMapScriptModule.init({
            mapId: 'map',
            sidebarId: 'sidebar',
            toggleBtnId: 'toggleSidebar',
            postListId: 'postList',
            keywordsGeo: window.keywords_geo || {}
        });
    });

    // Attach auth overlay listeners (works for both static and dynamic overlays)
    function attachAuthOverlayListeners(container) {
        // Google login
        container.querySelector('#googleLoginBtn')?.addEventListener('click', async () => {
            try { await signInWithGoogle(); }
            catch (err) { console.error("Google login failed:", err); }
        });

        // Github login
        container.querySelector('#githubLoginBtn')?.addEventListener('click', async () => {
            try { await signInWithGithub(); }
            catch (err) { console.error("Github login failed:", err); }
        });

    }
    window.attachAuthOverlayListeners = attachAuthOverlayListeners;

    // For static overlay in HTML (MemoryMap page)
    const staticOverlay = document.getElementById('authOverlay');
    if (staticOverlay) attachAuthOverlayListeners(staticOverlay);

    const authRequiredContent = document.querySelector('[data-auth-required-content]');
    if (authRequiredContent && staticOverlay) {
        if (typeof window.onAuthStateChanged !== 'function') {
            console.error('Firebase authentication is unavailable; protected content remains hidden.');
        } else {
            window.onAuthStateChanged(user => {
                const hasAccess = hasPrivilegedAccess(user);
                authRequiredContent.hidden = !hasAccess;
                staticOverlay.style.display = hasAccess ? 'none' : 'flex';
            });
        }
    }

});


// Tracker script injection
if (window.location.hostname === "metodlangus.github.io") {
    var s = document.createElement("script");
    s.src = "https://efreecode.com/js.js";
    s.id = "eXF-mlangus-0";
    s.async = true;
    s.defer = true;
    document.querySelector('.tracker').appendChild(s);
}


// Google Analytics (GA4) script injection
if (window.location.hostname === "metodlangus.github.io") {

    // Load gtag library
    const gaScript = document.createElement("script");
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=G-NMX36M4NT6";
    gaScript.async = true;
    document.head.appendChild(gaScript);

    // Init GA after library is available
    gaScript.onload = function () {
        window.dataLayer = window.dataLayer || [];
        function gtag() { dataLayer.push(arguments); }
        window.gtag = gtag;

        gtag('js', new Date());

        // Auth-aware GA4 init
        if (typeof firebase !== 'undefined') {
            firebase.auth().onAuthStateChanged(user => {
                gtag('config', 'G-NMX36M4NT6', {
                    anonymize_ip: true,
                    user_id: user ? user.uid : null  // Firebase UID, never email
                });

                // Optional: also set as a user property for easier segmentation
                if (user) {
                    gtag('set', 'user_properties', {
                        signed_in: 'true'
                    });
                }
            });
        } else {
            // Fallback if Firebase not on this page
            gtag('config', 'G-NMX36M4NT6', { anonymize_ip: true });
        }
    };
}

// First-visit welcome and cookie notice
document.addEventListener("DOMContentLoaded", function () {
  const hostname = window.location.hostname.toLowerCase();
  const isLiveSite = hostname === "metodlangus.github.io";
  const isLocalPreview = hostname === "127.0.0.1" || hostname === "localhost";
  if (!isLiveSite && !isLocalPreview) return;

  document.getElementById("cookie-banner")?.remove();

  const key = "cookie-consent-gorski";
  if (localStorage.getItem(key)) return;

  const modalStyle = document.createElement("style");
  modalStyle.textContent = `
    body.welcome-modal-open{overflow:hidden}
    #welcome-modal{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:20px;box-sizing:border-box}
    .welcome-modal-backdrop{position:absolute;inset:0;background:rgba(18,26,22,.68);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
    .welcome-modal-card{position:relative;width:min(520px,calc(100vw - 40px));max-height:calc(100vh - 40px);overflow-y:auto;box-sizing:border-box;padding:32px;border:1px solid rgba(255,255,255,.75);border-radius:18px;background:#fff;color:#2d3731;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.32);animation:welcome-modal-in 220ms ease-out}
    .welcome-modal-icon{width:64px;height:64px;margin:0 auto 12px;display:grid;place-items:center;border-radius:50%;background:#edf4ef;overflow:hidden}
    .welcome-modal-icon img{width:48px;height:48px;object-fit:contain}
    .welcome-modal-card h2{margin:0 0 14px;padding:0;border:0;color:#2d3731;font-family:Merriweather,serif;font-size:28px;line-height:1.25}
    .welcome-modal-language,.welcome-modal-cookies{margin:0;font-family:Open Sans,sans-serif;line-height:1.6}
    .welcome-modal-language{color:#4d5953;font-size:16px}
    .welcome-modal-translation-note{margin:14px 0 8px;color:#4d5953;font-family:Open Sans,sans-serif;font-size:14px;line-height:1.5}
    .welcome-modal-cookies{margin-top:18px;padding:13px 14px;border:1px solid #e7ebe8;border-radius:10px;background:#f7f9f7;color:#657069;font-size:13px}
    .welcome-modal-cookies strong{display:block;margin-bottom:2px;color:#46554d;font-size:14px}
    #welcome-modal-ok{min-width:150px;margin-top:14px;padding:11px 20px;border:0;border-radius:8px;background:#4a6956;color:#fff;cursor:pointer;font-family:Open Sans,sans-serif;font-size:15px;font-weight:700;transition:background 180ms ease,transform 180ms ease}
    #welcome-modal-ok:hover{background:#3d5948;transform:translateY(-1px)}
    #welcome-modal-ok:focus-visible{outline:3px solid rgba(74,105,86,.35);outline-offset:3px}
    @keyframes welcome-modal-in{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
    @media(max-width:600px){#welcome-modal{padding:14px}.welcome-modal-card{width:calc(100vw - 28px);max-height:calc(100vh - 28px);padding:24px 18px 20px;border-radius:14px}.welcome-modal-icon{width:48px;height:48px}.welcome-modal-card h2{font-size:23px}.welcome-modal-language{font-size:15px}#welcome-modal-ok{width:100%}}
    @media(prefers-reduced-motion:reduce){.welcome-modal-card{animation:none}#welcome-modal-ok{transition:none}}
  `;
  document.head.appendChild(modalStyle);

  const modal = document.createElement("div");
  modal.id = "welcome-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "welcome-modal-title");
  modal.setAttribute("aria-describedby", "welcome-modal-description");

  modal.innerHTML = `
    <div class="welcome-modal-backdrop"></div>
    <div class="welcome-modal-card">
      <div class="welcome-modal-icon" aria-hidden="true">
        <img src="https://metodlangus.github.io/photos/favicon.ico"}" alt="">
      </div>
      <h2 id="welcome-modal-title">Gorski užitki</h2>
      <p id="welcome-modal-description" class="welcome-modal-language">
        Dobrodošli na moji spletni strani „Gorski užitki“, na kateri so zajeti številni lepi trenutki, preživeti v naravi.
        Z odkrivanjem gorskega sveta se mi je čez leta začelo nabirati veliko fotografij, na katerih so ujeti številni lepi trenutki, preživeti v naravi.
        Številne lepe slike so se med množico drugih izgubile in ostale shranjene zgolj zase.
        Zato se je pojavila želja, da bi jih zbral na enem mestu in jim dal prostor, ki si ga zaslužijo.
      </p>
      <p class="welcome-modal-cookies">
        <strong>Piškoti in zasebnost</strong>
        Stran uporablja piškote za pravilno delovanje in anonimno analizo obiska.<br>
        <button id="welcome-modal-ok" type="button">V redu</button>
      </p>
      <p class="welcome-modal-translation-note">
        Don't understand Slovene? You can use the integrated Google Translate option at the bottom of the sidebar. First, click <strong>"V redu"</strong> to accept cookies and access the website.
      </p>
    </div>
  `;

  document.body.appendChild(modal);
  document.body.classList.add("welcome-modal-open");

  const closeModal = function () {
    localStorage.setItem(key, "yes");
    document.body.classList.remove("welcome-modal-open");
    modal.remove();
  };

  document.getElementById("welcome-modal-ok").addEventListener("click", closeModal);
});


(function() {
  const gpxExtensions = ['.gpx'];

  // Function to check if a URL ends with a GPX extension
  function isGPX(url) {
    return gpxExtensions.some(ext => url.toLowerCase().endsWith(ext));
  }

  // Listen for clicks on the document
  document.addEventListener('click', function(e) {
    let target = e.target;

    // Find the closest <a> element (for normal links and Leaflet buttons)
    const link = target.closest('a');
    if (!link) return;

    const href = link.getAttribute('href') || '';
    if (!href || !isGPX(href)) return;

    // Send event to Google Analytics
    if (typeof gtag === 'function') {
      gtag('event', 'download_gpx', {
        'event_category': 'GPX',
        'event_label': href,
        'transport_type': 'beacon'
      });
    }

    console.log('Tracked GPX download:', href); // for debugging
  });
})();


/* --------------------------------------------------
   FIREBASE AUTH (classic script version)
-------------------------------------------------- */

// Only initialize Firebase if the SDK is loaded on this page
if (typeof firebase !== 'undefined') {

    const firebaseConfig = {
      apiKey: "AIzaSyBmXpwWj65ZbTVqaHMJXyEeSjzsp5TuzZI",
      authDomain: "gorski-uzitki-auth.firebaseapp.com",
      projectId: "gorski-uzitki-auth",
      storageBucket: "gorski-uzitki-auth.firebasestorage.app",
      messagingSenderId: "893128496936",
      appId: "1:893128496936:web:1cbe8ee4521bd0a9c0a21d",
      measurementId: "G-HCKFX55W6D"
    };

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);

    // Auth objects
    const auth = firebase.auth();
    const googleProvider = new firebase.auth.GoogleAuthProvider();
    const githubProvider = new firebase.auth.GithubAuthProvider();

    // expose globally
    window.auth = auth;
    window.googleProvider = googleProvider;
    window.githubProvider = githubProvider;


    // -------- AUTH HELPERS --------
    function checkSignIn() {
      return new Promise(resolve => {
        auth.onAuthStateChanged(user => {
          resolve(!!user);
        });
      });
    }

    async function signIn(provider, name) {
      try {
        // If user already logged in → just link provider
        if (auth.currentUser) {
          const result = await auth.currentUser.linkWithPopup(provider);
          console.log(`${name} successfully linked to account`);
          alert(`${name} prijava je bila uspešno dodana vašemu računu.`);
          return result;
        }
        // Normal login
        const result = await auth.signInWithPopup(provider);
        console.log(`${name} login success:`, result.user);
        return result.user;

      } catch (err) {
        console.warn(`${name} login failed:`, err.code, err.message);

        const messages = {
          "auth/user-disabled":
            "Vaš račun je bil onemogočen s strani administratorja. Prosim, kontaktirajte za več informacij.",
          "auth/account-exists-with-different-credential":
            null, // handled separately below
          "auth/popup-closed-by-user":
            "Prijavno okno je bilo zaprto. Poskusite znova.",
          "auth/popup-blocked":
            "Brskalnik je blokiral prijavno okno. Prosimo, dovolite pojavna okna za to stran.",
          "auth/cancelled-popup-request":
            null, // silent — user just opened another popup
          "auth/network-request-failed":
            "Napaka omrežja. Preverite internetno povezavo in poskusite znova.",
          "auth/too-many-requests":
            "Preveč poskusov prijave. Počakajte nekaj minut in poskusite znova.",
          "auth/user-not-found":
            "Račun s temi podatki ne obstaja.",
          "auth/invalid-credential":
            "Neveljavni podatki za prijavo. Prosimo, poskusite znova.",
        };

        if (err.code === "auth/account-exists-with-different-credential") {
          const email = err.customData?.email;
          try {
            const methods = await auth.fetchSignInMethodsForEmail(email);
            const providerMap = {
              "google.com": "Google",
              "github.com": "GitHub",
              "password": "e-pošto"
            };
            const providerName = providerMap[methods?.[0]] || "drugim ponudnikom";
            alert(`Račun z emailom ${email} že obstaja. Prosimo, prijavite se z ${providerName}.`);
          } catch (e) {
            console.error("Provider detection failed:", e);
            alert("Ta e-poštni naslov je že povezan z drugim računom. Poskusite se prijaviti drugače.");
          }
          return;
        }

        const userMessage = messages[err.code];
        if (userMessage) {
          alert(userMessage);
        } else {
          // Fallback for any unhandled Firebase error
          alert(`Prijava ni uspela (${err.code}). Prosimo, poskusite znova ali kontaktirajte podporo.`);
        }
      }
    }

    function signInWithGoogle() {
      return signIn(googleProvider, "Google");
    }

    function signInWithGithub() {
      return signIn(githubProvider, "GitHub");
    }

    // Expose to window
    window.checkSignIn = checkSignIn;
    window.signInWithGoogle = signInWithGoogle;
    window.signInWithGithub = signInWithGithub;
    window.onAuthStateChanged = auth.onAuthStateChanged.bind(auth);
}

function isAdminUnlocked() {
    return localStorage.getItem('adminUnlocked') === 'true';
}

function hasPrivilegedAccess(user) {
    return !!user || isAdminUnlocked();
}

function lockAdminMode() {
    localStorage.removeItem('adminUnlocked');
    window.location.reload();
}

window.isAdminUnlocked = isAdminUnlocked;
window.hasPrivilegedAccess = hasPrivilegedAccess;
window.lockAdminMode = lockAdminMode;

// Show/hide track stats containers depending on access
function updateStatsVisibility(user) {
    const show = hasPrivilegedAccess(user);
    document.querySelectorAll('.my-stats-container').forEach(el => {
        el.style.display = show ? 'flex' : 'none';
    });
}

if (typeof checkSignIn === 'function') {
    checkSignIn().then(user => updateStatsVisibility(user)).catch(() => updateStatsVisibility(null));
}
if (window.onAuthStateChanged) {
    window.onAuthStateChanged(user => updateStatsVisibility(user));
}

(function () {
    const FOOTER_SELECTOR = '.site-footer';
    const SECRET_SEQUENCE = ['L', 'L', 'L', 'LH'];
    const LOCK_SEQUENCE = ['R', 'R', 'R'];

    const MAX_SEQUENCE_TIME_MS = 5000;
    const MAX_LOCK_SEQUENCE_TIME_MS = 2000;
    const LONG_PRESS_MS = 2000;

    let enteredSequence = [];
    let sequenceStartTime = null;

    let lockSequence = [];
    let lockSequenceStartTime = null;

    let pressTimer = null;
    let pressStartTime = 0;
    let longPressTriggered = false;
    let pressedZone = null;

    function unlockAdminMode() {
        localStorage.setItem('adminUnlocked', 'true');

        console.info('Admin mode unlocked');
        window.location.reload();
    }

    function resetSequence() {
        enteredSequence = [];
        sequenceStartTime = null;
    }

    function lockAdminModeFromFooter() {
        console.log('[ADMIN] Lock sequence completed.');

        localStorage.removeItem('adminUnlocked');

        console.log('[ADMIN] adminUnlocked removed from localStorage.');
        window.location.reload();
    }

    function resetLockSequence(reason) {
        console.log('[ADMIN] Reset lock sequence:', reason);

        lockSequence = [];
        lockSequenceStartTime = null;
    }

    function addLockAction(action) {

        // Optional: lock only when currently privileged
        const currentUser = window.auth?.currentUser || null;

        if (!hasPrivilegedAccess(currentUser)) {
            return;
        }

        const now = Date.now();

        if (action !== 'R') {
            resetLockSequence('Not a right click.');
            return;
        }

        if (!lockSequenceStartTime) {
            lockSequenceStartTime = now;
        }

        const elapsed = now - lockSequenceStartTime;

        if (elapsed > MAX_LOCK_SEQUENCE_TIME_MS) {
            resetLockSequence('Timeout.');
            lockSequenceStartTime = now;
        }

        lockSequence.push(action);

        if (lockSequence.length > LOCK_SEQUENCE.length) {
            lockSequence.shift();
        }

        console.log('[ADMIN] Lock sequence:', lockSequence);

        const isCorrect = lockSequence.every((value, index) => {
            return value === LOCK_SEQUENCE[index];
        });

        if (!isCorrect) {
            resetLockSequence('Wrong sequence.');
            return;
        }

        if (lockSequence.length === LOCK_SEQUENCE.length) {
            lockAdminModeFromFooter();
        }
    }

    function addSecretAction(action) {
        addLockAction(action);
        
        const now = Date.now();

        if (!sequenceStartTime) {
            sequenceStartTime = now;
        }

        if ((now - sequenceStartTime) > MAX_SEQUENCE_TIME_MS) {
            resetSequence();
            sequenceStartTime = now;
        }

        enteredSequence.push(action);

        if (enteredSequence.length > SECRET_SEQUENCE.length) {
            enteredSequence.shift();
        }

        const isCorrectSoFar = enteredSequence.every((value, index) => {
            return value === SECRET_SEQUENCE[index];
        });

        if (!isCorrectSoFar) {
            resetSequence();

            // If current action can be first action, keep it
            if (action === SECRET_SEQUENCE[0]) {
                enteredSequence = [action];
                sequenceStartTime = now;
            }

            return;
        }

        if (enteredSequence.length === SECRET_SEQUENCE.length) {
            unlockAdminMode();
        }
    }

    function getFooterZone(event, footer) {
        const rect = footer.getBoundingClientRect();
        const x = event.clientX - rect.left;

        return x < rect.width / 2 ? 'L' : 'R';
    }

    function initFooterAdminUnlock() {
        const footer = document.querySelector(FOOTER_SELECTOR);
        if (!footer) return;

        footer.addEventListener('pointerdown', function (event) {

            if (event.button !== undefined && event.button !== 0) return;

            event.preventDefault();

            if (footer.setPointerCapture && event.pointerId !== undefined) {
                try {
                    footer.setPointerCapture(event.pointerId);
                } catch (err) {
                }
            }

            pressedZone = getFooterZone(event, footer);
            pressStartTime = Date.now();
            longPressTriggered = false;

            clearTimeout(pressTimer);

            pressTimer = setTimeout(function () {
                if (!pressedZone) {
                    return;
                }

                longPressTriggered = true;

                const action = pressedZone + 'H';

                addSecretAction(action);
            }, LONG_PRESS_MS);
        }, { passive: false });


        footer.addEventListener('pointerup', function (event) {

            event.preventDefault();

            clearTimeout(pressTimer);

            if (!pressedZone) {
                return;
            }

            const pressDuration = Date.now() - pressStartTime;

            if (!longPressTriggered && pressDuration < LONG_PRESS_MS) {
                const releasedZone = getFooterZone(event, footer);

                if (releasedZone === pressedZone) {
                    addSecretAction(pressedZone);
                }
            }

            if (footer.releasePointerCapture && event.pointerId !== undefined) {
                try {
                    footer.releasePointerCapture(event.pointerId);
                } catch (err) {
                }
            }

            pressedZone = null;
            longPressTriggered = false;
        }, { passive: false });


        footer.addEventListener('pointerleave', function (event) {
            // On mobile, small finger movement can trigger pointerleave.
            // Do not cancel touch sequence here.
            if (event.pointerType === 'touch') {
                return;
            }

            clearTimeout(pressTimer);
            pressedZone = null;
            longPressTriggered = false;
        });


        footer.addEventListener('pointercancel', function () {
            clearTimeout(pressTimer);
            pressedZone = null;
            longPressTriggered = false;
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initFooterAdminUnlock);
    } else {
        initFooterAdminUnlock();
    }
})();

// Shifting for Google Translate banner (to prevent it from covering the header)
(function() {
  const SHIFT_CLASS = 'translate-shift';
  const SHIFT_CLASS_ALWAYS = 'translate-shift-always';

  const menuBtn = document.querySelector('.menu-toggle');
  const sidebar = document.getElementById('sidebar');
  const searchBtn = document.getElementById('searchToggle');
  const searchBox = document.getElementById('searchContainer');

  function getBannerHeight() {
    const banner = document.querySelector('iframe.goog-te-banner-frame');
    return banner ? (banner.offsetHeight || 50) : 50;
  }

  function isTranslated() {
    return document.documentElement.classList.contains('translated-ltr')
  }

  function updateLayout() {
    if (isTranslated()) {
      const height = getBannerHeight();

      document.body.style.setProperty('--translate-bar-height', `${height}px`);

      menuBtn?.classList.add(SHIFT_CLASS);
      sidebar?.classList.add(SHIFT_CLASS);
      searchBtn?.classList.add(SHIFT_CLASS_ALWAYS);
      searchBox?.classList.add(SHIFT_CLASS_ALWAYS);

    } else {
      document.body.style.removeProperty('--translate-bar-height');

      menuBtn?.classList.remove(SHIFT_CLASS);
      sidebar?.classList.remove(SHIFT_CLASS);
      searchBtn?.classList.remove(SHIFT_CLASS_ALWAYS);
      searchBox?.classList.remove(SHIFT_CLASS_ALWAYS);
    }
  }

  // Watch for class changes on <html>
  const observer = new MutationObserver(updateLayout);

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class']
  });

  // Run once on load (in case already translated)
  window.addEventListener('load', updateLayout);
})();