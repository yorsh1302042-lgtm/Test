// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const registration = await navigator.serviceWorker.register('/sw.js');
            console.log('SW registered: ', registration);

            // If a worker is already waiting (previous install), request it to skip waiting
            if (registration.waiting) {
                console.log('SW: found waiting worker — requesting skipWaiting');
                registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            }

            // Handle updates when a new worker is installing
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                if (!newWorker) return;
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed') {
                        if (navigator.serviceWorker.controller) {
                            // There's an existing controller: new version available
                            console.log('SW: new worker installed — requesting skipWaiting');
                            // Ask the new worker to activate immediately
                            newWorker.postMessage({ type: 'SKIP_WAITING' });
                            // Optional: show a UI notification to the user
                            showUpdateNotification();
                        } else {
                            // First install
                            console.log('SW: installed for the first time');
                        }
                    }
                });
            });

            // When the new service worker activates and takes control, reload to use updated assets
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                console.log('SW: controller changed — reloading page to activate new SW');
                window.location.reload();
            });
        } catch (error) {
            console.log('SW registration failed: ', error);
        }
    });
}

// PWA Install Prompt
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBanner();
});

function showInstallBanner() {
    const banner = document.getElementById('pwa-install-banner');
    const installBtn = document.getElementById('pwa-install-btn');
    const dismissBtn = document.getElementById('pwa-dismiss-btn');
    
    if (banner && !localStorage.getItem('pwa-dismissed')) {
        banner.classList.remove('hidden');
        setTimeout(() => {
            banner.style.transform = 'translateY(0)';
        }, 100);
        
        installBtn.addEventListener('click', async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log(`User response to the install prompt: ${outcome}`);
                deferredPrompt = null;
                hideInstallBanner();
            }
        });
        
        dismissBtn.addEventListener('click', () => {
            localStorage.setItem('pwa-dismissed', 'true');
            hideInstallBanner();
        });
    }
}

function hideInstallBanner() {
    const banner = document.getElementById('pwa-install-banner');
    if (banner) {
        banner.style.transform = 'translateY(100%)';
        setTimeout(() => {
            banner.classList.add('hidden');
        }, 300);
    }
}

function showUpdateNotification() {
    showNotification('Nueva versión disponible. Recarga la página para actualizar.', 'info');
}

// Inicialización cuando el DOM está listo
document.addEventListener('DOMContentLoaded', async function() {
    // Inicializar Lucide icons
    lucide.createIcons();

    // Inicializar traducciones y selector de idioma
    await initI18n();

    // Inicializar todas las funcionalidades después de i18n
    initializeApp();
});

// Sistema de internacionalización mejorado
async function initI18n() {
    const defaultLang = 'es';
    const supported = ['es', 'en'];
    const saved = localStorage.getItem('site-lang');
    const browser = navigator.language ? navigator.language.split('-')[0] : defaultLang;
    const lang = saved || (supported.includes(browser) ? browser : defaultLang);

    async function applyLang(l) {
        try {
            // Cargar traducciones (cache-busted para evitar que el service worker devuelva versiones antiguas)
            const res = await fetch(cacheBustedUrl(`i18n/${l}.json`));
            if (!res.ok) throw new Error('i18n not found');
            const dict = await res.json();

            // Aplicar traducciones simples
            Object.keys(dict).forEach(key => {
                if (['projects', 'skills', 'typewriter', 'contact', 'stats', 'nav'].includes(key)) return;
                const el = document.getElementById(key);
                if (el) el.textContent = dict[key];
            });

            // Aplicar etiquetas de contacto (si existen)
            ['contact-label-email','contact-label-phone','contact-label-location','contact-label-availability'].forEach(id => {
                const el = document.getElementById(id);
                if (el && dict[id]) el.textContent = dict[id];
            });

            // Aplicar labels y placeholders del formulario
            const labelName = document.getElementById('label-name');
            const labelEmail = document.getElementById('label-email');
            const labelMessage = document.getElementById('label-message');
            if (labelName && dict['label-name']) labelName.textContent = dict['label-name'];
            if (labelEmail && dict['label-email']) labelEmail.textContent = dict['label-email'];
            if (labelMessage && dict['label-message']) labelMessage.textContent = dict['label-message'];

            const inputName = document.getElementById('name');
            const inputEmail = document.getElementById('email');
            const textareaMessage = document.getElementById('message');
            if (inputName && dict['placeholder-name']) inputName.placeholder = dict['placeholder-name'];
            if (inputEmail && dict['placeholder-email']) inputEmail.placeholder = dict['placeholder-email'];
            if (textareaMessage && dict['placeholder-message']) textareaMessage.placeholder = dict['placeholder-message'];

            // Botón de envío (texto separado para no eliminar el icono)
            const btnSubmitLabel = document.getElementById('btn-submit-label');
            if (btnSubmitLabel && dict['btn-submit-text']) btnSubmitLabel.textContent = dict['btn-submit-text'];

            // Aplicar unidad de edad si existe
            if (dict.age_unit) {
                const ageUnitEl = document.getElementById('age-unit');
                if (ageUnitEl) ageUnitEl.textContent = dict.age_unit;
            }

            // Aplicar resumen y detalles del about si existen
            const heroSummaryEl = document.getElementById('hero-summary');
            if (heroSummaryEl && dict['hero-summary']) heroSummaryEl.textContent = dict['hero-summary'];
            const about1 = document.getElementById('about-detail-1');
            const about2 = document.getElementById('about-detail-2');
            if (about1 && dict['about-detail-1']) about1.textContent = dict['about-detail-1'];
            if (about2 && dict['about-detail-2']) about2.textContent = dict['about-detail-2'];

            // Actualizar navegación
            if (dict.nav) {
                Object.keys(dict.nav).forEach(key => {
                    const navEl = document.getElementById(`nav-${key}`);
                    const mobileNavEl = document.getElementById(`mobile-nav-${key}`);
                    if (navEl) navEl.textContent = dict.nav[key];
                    if (mobileNavEl) mobileNavEl.textContent = dict.nav[key];
                });
            }

            // Configurar typewriter
            if (dict.typewriter && Array.isArray(dict.typewriter)) {
                window.__typewriterTitles = dict.typewriter;
            }

            // Cargar y aplicar datos del CV (force fresh fetch to avoid stale SW/cache)
            await loadCVData(l, dict, { force: true });

            // Actualizar estadísticas
            if (dict.stats) {
                Object.keys(dict.stats).forEach(key => {
                    const el = document.getElementById(`stat-${key}`);
                    if (el) el.textContent = dict.stats[key];
                });
            }

            // Actualizar etiquetas de las estadísticas (texto explicativo)
            if (dict.stats_labels) {
                Object.keys(dict.stats_labels).forEach(key => {
                    const labelEl = document.getElementById(`stat-label-${key}`);
                    if (labelEl) labelEl.textContent = dict.stats_labels[key];
                });
            }

            // Actualizar idioma del documento
            document.documentElement.lang = l;
            
            // Guardar preferencia
            localStorage.setItem('site-lang', l);

            // Actualizar botones de idioma
            updateLanguageButtons(l);

            // Footer rights
            const footerRights = document.getElementById('footer-rights');
            if (footerRights && dict['footer-rights']) footerRights.textContent = dict['footer-rights'];

            // Re-render Lucide icons after DOM text updates so icons inherit currentColor
            if (window.lucide && typeof window.lucide.createIcons === 'function') {
                window.lucide.createIcons();
            }

        } catch (err) {
            console.warn('Error cargando i18n:', err);
        }
    }

    // Configurar botones de idioma (await the async applyLang so UI + CV update completes)
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const l = btn.dataset.lang;
            await applyLang(l);
        });
    });

    // Aplicar idioma inicial
    await applyLang(lang);
}

// Helper para añadir cache-busting a recursos JSON que a veces quedan obsoletos por el service worker
function cacheBustedUrl(url) {
    // Usa un parámetro timestamp para forzar petición nueva. En producción es mejor versionar (cambiar CACHE_NAME en sw.js)
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}v=${Date.now()}`;
}

async function loadCVData(lang, dict, options = {}) {
    try {
        // If force is true, add a timestamp to bypass any SW cached response (development helper)
        const url = options.force ? cacheBustedUrl(`data/cv-${lang}.json`) : `data/cv-${lang}.json`;
        const resCv = await fetch(url);
        if (!resCv.ok) throw new Error('CV data not found');
        const cv = await resCv.json();

        // Actualizar información del hero
        updateHeroSection(cv);
        
        // Actualizar proyectos
        updateProjectsSection(cv, dict);
        
        // Actualizar habilidades
        updateSkillsSection(cv, dict);
        
        // Actualizar experiencia
        updateExperienceSection(cv);
        
        // Actualizar educación
        updateEducationSection(cv);
        
        // Actualizar contacto
        updateContactSection(cv);
        
        // Actualizar idiomas
        updateLanguagesSection(cv);
        
        // Actualizar enlaces del CV
        updateCVLinks(lang);

    } catch (err) {
        console.warn('Error cargando datos del CV:', err);
    }
}

function updateHeroSection(cv) {
    // Nombre
    if (cv.name) {
        const parts = cv.name.split(' ');
        const heroName = document.getElementById('hero-name');
        const heroLast = document.getElementById('hero-last');
        if (heroName && heroLast) {
            heroName.textContent = parts.slice(0, 2).join(' ');
            heroLast.textContent = parts.slice(2).join(' ');
        }
    }

    // Título y resumen
    const heroTitle = document.getElementById('hero-title');
    const heroSummary = document.getElementById('hero-summary');
    const heroLocation = document.getElementById('hero-location');
    
    if (heroTitle && cv.title) heroTitle.textContent = cv.title;
    if (heroSummary && cv.summary) heroSummary.textContent = cv.summary;
    if (heroLocation && cv.contact?.location) heroLocation.textContent = cv.contact.location;
}

function updateProjectsSection(cv, dict) {
    const container = document.getElementById('projects-container');
    if (!container) return;

    // Prefer canonical data from the CV JSON (cv) when available; fall back to i18n dict
    const projects = (cv && Array.isArray(cv.projects) && cv.projects.length) ? cv.projects : (dict.projects || cv.projects || []);
    container.innerHTML = '';

    projects.forEach((project, index) => {
        const card = document.createElement('div');
        card.className = 'project-card group';
        
        const colors = [
            { bg: 'bg-blue-100', text: 'text-blue-600', hover: 'group-hover:bg-blue-600' },
            { bg: 'bg-purple-100', text: 'text-purple-600', hover: 'group-hover:bg-purple-600' },
            { bg: 'bg-green-100', text: 'text-green-600', hover: 'group-hover:bg-green-600' }
        ];
        const color = colors[index % colors.length];
        
        card.innerHTML = `
            <div class="project-icon ${color.bg} ${color.text} ${color.hover} group-hover:text-white">
                <i data-lucide="${project.icon || 'folder-open'}" class="w-8 h-8"></i>
            </div>
            <h3 class="project-title">${project.title}</h3>
            <p class="project-description">${project.description}</p>
            ${project.status ? `<div class="project-status mb-3"><span class="status-badge">${project.status}</span></div>` : ''}
            <div class="project-tags">
                ${(project.tags || project.technologies || []).map(tag => 
                    `<span class="tag">${tag}</span>`
                ).join('')}
            </div>
        `;
        container.appendChild(card);
    });
    
    lucide.createIcons();
}

function updateSkillsSection(cv, dict) {
    const container = document.getElementById('skills-container');
    if (!container) return;

    // Prefer canonical skills from the CV JSON first
    const skills = (cv && Array.isArray(cv.skills) && cv.skills.length) ? cv.skills : (dict.skills || cv.skills || []);
    container.innerHTML = '';

    const skillIcons = ['code', 'palette', 'server', 'database', 'cloud', 'paintbrush'];
    const skillColors = [
        { bg: 'bg-blue-100', text: 'text-blue-600' },
        { bg: 'bg-purple-100', text: 'text-purple-600' },
        { bg: 'bg-green-100', text: 'text-green-600' },
        { bg: 'bg-orange-100', text: 'text-orange-600' },
        { bg: 'bg-red-100', text: 'text-red-600' },
        { bg: 'bg-teal-100', text: 'text-teal-600' }
    ];
    
    skills.forEach((skill, idx) => {
        const card = document.createElement('div');
        card.className = 'skill-card';
        const color = skillColors[idx % skillColors.length];
        
        card.innerHTML = `
            <div class="skill-icon ${color.bg} ${color.text}">
                <i data-lucide="${skillIcons[idx % skillIcons.length]}" class="w-8 h-8"></i>
            </div>
            <h3 class="skill-title">${skill.split(',')[0].trim()}</h3>
            <p class="skill-description">${skill}</p>
        `;
        container.appendChild(card);
    });
    
    lucide.createIcons();
}

function updateExperienceSection(cv) {
    const container = document.getElementById('experience-container');
    if (!container || !cv.experience) return;

    container.innerHTML = '';

    cv.experience.forEach((exp, index) => {
        const item = document.createElement('div');
        item.className = 'experience-item';
        
        item.innerHTML = `
            <div class="experience-timeline">
                <div class="timeline-dot"></div>
                ${index < cv.experience.length - 1 ? '<div class="timeline-line"></div>' : ''}
            </div>
            <div class="experience-content">
                <div class="experience-header">
                    <h3 class="experience-title">${exp.position}</h3>
                    <span class="experience-period">${exp.period}</span>
                </div>
                <p class="experience-company">${exp.company}</p>
                <p class="experience-description">${exp.description}</p>
            </div>
        `;
        container.appendChild(item);
    });
}

function updateEducationSection(cv) {
    const container = document.getElementById('education-container');
    if (!container || !cv.education) return;

    container.innerHTML = '';

    cv.education.forEach((edu, index) => {
        const item = document.createElement('div');
        item.className = 'education-item';
        
        item.innerHTML = `
            <div class="education-icon">
                <i data-lucide="graduation-cap" class="w-8 h-8 text-primary-600"></i>
            </div>
            <div class="education-content">
                <h3 class="education-degree">${edu.degree}</h3>
                <p class="education-institution">${edu.institution}</p>
                <div class="education-details">
                    <span class="education-year">${edu.year}</span>
                    ${edu.status ? `<span class="education-status">${edu.status}</span>` : ''}
                </div>
            </div>
        `;
        container.appendChild(item);
    });

    lucide.createIcons();
}

function updateContactSection(cv) {
    if (!cv.contact) return;

    const contactEmail = document.getElementById('contact-email');
    const contactPhone = document.getElementById('contact-phone');
    const contactLocation = document.getElementById('contact-location');
    const contactAvailability = document.getElementById('contact-availability');

    if (contactEmail && cv.contact.email) {
        contactEmail.href = `mailto:${cv.contact.email}`;
        contactEmail.textContent = cv.contact.email;
    }

    if (contactPhone && cv.contact.phone) {
        contactPhone.href = `tel:${cv.contact.phone}`;
        contactPhone.textContent = cv.contact.phone;
    }

    if (contactLocation && cv.contact.location) {
        contactLocation.textContent = cv.contact.location;
    }

    if (contactAvailability && cv.contact.availability) {
        contactAvailability.textContent = cv.contact.availability;
    }
}

function updateLanguagesSection(cv) {
    const container = document.getElementById('languages-container');
    if (!container || !cv.languages) return;

    container.innerHTML = '';

    cv.languages.forEach(lang => {
        const item = document.createElement('div');
        item.className = 'language-card';
        
        const levelClass = lang.level.toLowerCase() === 'nativo' || lang.level.toLowerCase() === 'native' 
            ? 'native' : 'fluent';
        
        item.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="language-flag">${lang.flag}</div>
                <span class="font-medium text-gray-900">${lang.name}</span>
                <span class="language-level ${levelClass}">${lang.level}</span>
            </div>
        `;
        container.appendChild(item);
    });
}

async function updateCVLinks(lang) {
    const heroCv = document.getElementById('cv-link-hero');
    const footerCv = document.getElementById('cv-link-footer');
    
    const cvPath = lang === 'es' 
        ? 'public/Curriculum Vitae (Español).pdf'
        : 'public/Curriculum Vitae (English).pdf';
    
    // Use URL-encoded filenames so links work on servers and browsers
    const filename = lang === 'es'
        ? 'Curriculum Vitae (Español).pdf'
        : 'Curriculum Vitae (English).pdf';

    const cvHref = 'public/' + encodeURIComponent(filename);

    if (heroCv) heroCv.href = cvHref;
    if (footerCv) footerCv.href = cvHref;
}

function updateLanguageButtons(currentLang) {
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.remove('active', 'bg-primary-600', 'text-white');
        btn.classList.add('text-gray-600');
        
        if (btn.dataset.lang === currentLang) {
            btn.classList.add('active', 'bg-primary-600', 'text-white');
            btn.classList.remove('text-gray-600');
        }
    });
}

function initializeApp() {
    calculateAge();
    initTypewriterEffect();
    initScrollAnimations();
    initMobileMenu();
    initSmoothScrolling();
    initContactForm();
    initActiveNavigation();
    initParallaxEffects();
    initIntersectionObserver();
}

// Calcular edad dinámicamente
function calculateAge() {
    const birthDate = new Date(2004, 1, 13); // 13 de febrero de 2004
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    const dayDiff = today.getDate() - birthDate.getDate();

    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
        age--;
    }
    
    const ageElement = document.getElementById('age');
    if (ageElement) {
        ageElement.textContent = age;
    }
}

// Efecto de escritura mejorado
function initTypewriterEffect() {
    const el = document.getElementById('typing-title');
    if (!el) return;

    const titles = (window.__typewriterTitles && Array.isArray(window.__typewriterTitles) && window.__typewriterTitles.length)
        ? window.__typewriterTitles
        : ['Desarrollador Full-stack', 'TSU en Desarrollo Multiplataforma', 'Especialista en React & Node.js'];

    let index = 0;
    let charIndex = 0;
    let deleting = false;

    function tick() {
        const current = titles[index];
        if (deleting) {
            charIndex = Math.max(0, charIndex - 1);
        } else {
            charIndex = Math.min(current.length, charIndex + 1);
        }

        el.textContent = current.substring(0, charIndex);

        let delay = deleting ? 50 : 120;
        if (!deleting && charIndex === current.length) {
            delay = 2000;
            deleting = true;
        } else if (deleting && charIndex === 0) {
            deleting = false;
            index = (index + 1) % titles.length;
            delay = 500;
        }

        setTimeout(tick, delay);
    }

    tick();
}

// Animaciones de scroll mejoradas con Intersection Observer
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-fade-in-up');
                
                // Animar elementos hijos con delay escalonado
                const children = entry.target.querySelectorAll('.project-card, .skill-card, .stat-card, .experience-item, .education-item');
                children.forEach((child, index) => {
                    setTimeout(() => {
                        child.style.opacity = '1';
                        child.style.transform = 'translateY(0)';
                    }, index * 150);
                });
            }
        });
    }, observerOptions);
    
    // Observar secciones
    document.querySelectorAll('section').forEach(section => {
        observer.observe(section);
    });
    
    // Preparar elementos para animación
    document.querySelectorAll('.project-card, .skill-card, .stat-card, .experience-item, .education-item').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
    });
}

// Intersection Observer para animaciones más suaves
function initIntersectionObserver() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
            }
        });
    }, observerOptions);

    // Observar elementos animables
    document.querySelectorAll('.stat-card, .project-card, .skill-card').forEach(el => {
        observer.observe(el);
    });
}

// Menú móvil mejorado
function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileMenuPanel = document.getElementById('mobile-menu-panel');
    const mobileMenuClose = document.getElementById('mobile-menu-close');
    const mobileMenuOverlay = document.getElementById('mobile-menu-overlay');
    
    function openMobileMenu() {
        mobileMenu.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        setTimeout(() => {
            mobileMenuPanel.style.transform = 'translateX(0)';
        }, 10);
    }
    
    function closeMobileMenu() {
        mobileMenuPanel.style.transform = 'translateX(100%)';
        document.body.style.overflow = '';
        setTimeout(() => {
            mobileMenu.classList.add('hidden');
        }, 300);
    }
    
    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', openMobileMenu);
    if (mobileMenuClose) mobileMenuClose.addEventListener('click', closeMobileMenu);
    if (mobileMenuOverlay) mobileMenuOverlay.addEventListener('click', closeMobileMenu);
    
    // Cerrar menú al hacer clic en enlaces
    document.querySelectorAll('#mobile-menu a[href^="#"]').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });
}

// Scroll suave
function initSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const offsetTop = target.offsetTop - 80;
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Formulario de contacto mejorado
function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        // Estado de carga
        submitBtn.classList.add('loading');
        submitBtn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 mr-2 animate-spin"></i>Enviando...';
        submitBtn.disabled = true;
        
        try {
            // Simular envío (aquí integrarías con tu backend)
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Mostrar mensaje de éxito
            showNotification('¡Mensaje enviado correctamente!', 'success');
            form.reset();
            
        } catch (error) {
            showNotification('Error al enviar el mensaje. Inténtalo de nuevo.', 'error');
        } finally {
            // Restaurar botón
            submitBtn.classList.remove('loading');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            lucide.createIcons();
        }
    });
}

// Navegación activa mejorada
function initActiveNavigation() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    
    function updateActiveNav() {
        const scrollPos = window.scrollY + 100;
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');
            
            if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }
    
    // Throttle scroll events for better performance
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                updateActiveNav();
                ticking = false;
            });
            ticking = true;
        }
    });
    
    updateActiveNav();
}

// Efectos de parallax sutiles
function initParallaxEffects() {
    let ticking = false;
    
    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                const scrolled = window.pageYOffset;
                const parallaxElements = document.querySelectorAll('.parallax');
                
                parallaxElements.forEach(element => {
                    const speed = element.dataset.speed || 0.5;
                    const yPos = -(scrolled * speed);
                    element.style.transform = `translateY(${yPos}px)`;
                });
                
                ticking = false;
            });
            ticking = true;
        }
    });
}

// Sistema de notificaciones mejorado
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    const icons = {
        success: 'check-circle',
        error: 'alert-circle',
        info: 'info'
    };
    
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500'
    };
    
    notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg transform translate-x-full transition-all duration-300 ${colors[type]} text-white max-w-sm`;
    notification.innerHTML = `
        <div class="flex items-center space-x-3">
            <i data-lucide="${icons[type]}" class="w-5 h-5 flex-shrink-0"></i>
            <p class="text-sm font-medium">${message}</p>
        </div>
    `;
    
    document.body.appendChild(notification);
    lucide.createIcons();
    
    // Mostrar notificación
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Ocultar después de 4 segundos
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 4000);
}

// Detección de conectividad
function initNetworkDetection() {
    function updateOnlineStatus() {
        const status = navigator.onLine ? 'online' : 'offline';
        document.body.classList.toggle('offline', !navigator.onLine);
        
        if (!navigator.onLine) {
            showNotification('Sin conexión a internet. Algunas funciones pueden no estar disponibles.', 'error');
        }
    }

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();
}

// Lazy loading para imágenes
function initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.remove('lazy');
                imageObserver.unobserve(img);
            }
        });
    });
    
    images.forEach(img => imageObserver.observe(img));
}

// Manejo de errores global
window.addEventListener('error', (e) => {
    console.error('Error capturado:', e.error);
    showNotification('Ha ocurrido un error inesperado.', 'error');
});

// Inicializar funcionalidades adicionales cuando todo esté cargado
window.addEventListener('load', () => {
    initNetworkDetection();
    initLazyLoading();
    
    // Precargar recursos críticos
    const criticalResources = [
        'i18n/es.json',
        'i18n/en.json',
        'data/cv-es.json',
        'data/cv-en.json'
    ];
    
    criticalResources.forEach(resource => {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = resource;
        document.head.appendChild(link);
    });
});

// Utilidades
const utils = {
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    throttle: (func, limit) => {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },
    
    animateNumber: (element, start, end, duration) => {
        const startTime = performance.now();
        
        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const current = Math.floor(start + (end - start) * progress);
            element.textContent = current;
            
            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }
        
        requestAnimationFrame(update);
    }
};

// Exportar utilidades
window.portfolioUtils = utils;