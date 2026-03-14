/*==================== SPACE BACKGROUND (STARS + MOUSE ATTRACTION) ====================*/
const initSpaceBackground = () => {
    const canvas = document.getElementById("space-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let width  = canvas.width  = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    // Mouse position (starts off-screen so stars don't cluster at origin)
    const mouse = { x: -9999, y: -9999 };

    const NUM_STARS      = 280;
    const BASE_SPEED     = 0.35;
    const ATTRACT_RADIUS = 200;   // px – stars inside this zone get pulled
    const ATTRACT_FORCE  = 0.14;  // stronger pull = stars rush in faster
    const MAX_SPEED      = 7;     // higher cap = stars can move very fast
    const LINE_RADIUS    = 120;   // constellation lines zone

    let stars = [];

    const createStar = (x, y) => ({
        x:      x  ?? Math.random() * width,
        y:      y  ?? Math.random() * height,
        radius: Math.random() * 1.4 + 0.2,
        vx:     (Math.random() - 0.5) * BASE_SPEED,
        vy:     (Math.random() - 0.5) * BASE_SPEED,
        alpha:  Math.random() * 0.6 + 0.2,
        baseAlpha: 0,            // set after creation
        pulseOffset: Math.random() * Math.PI * 2,
    });

    for (let i = 0; i < NUM_STARS; i++) {
        const s = createStar();
        s.baseAlpha = s.alpha;
        stars.push(s);
    }

    let time = 0;

    function draw() {
        ctx.clearRect(0, 0, width, height);
        time += 0.008;

        // ── Cursor glow aura ──────────────────────────────
        if (mouse.x > 0) {
            const grd = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, ATTRACT_RADIUS);
            grd.addColorStop(0,   "rgba(99,102,241,0.08)");
            grd.addColorStop(0.5, "rgba(99,102,241,0.03)");
            grd.addColorStop(1,   "rgba(0,0,0,0)");
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, ATTRACT_RADIUS, 0, Math.PI * 2);
            ctx.fillStyle = grd;
            ctx.fill();
        }

        // ── Constellation lines near cursor ───────────────
        for (let i = 0; i < stars.length; i++) {
            const dx = stars[i].x - mouse.x;
            const dy = stars[i].y - mouse.y;
            const distToMouse = Math.sqrt(dx * dx + dy * dy);

            if (distToMouse < LINE_RADIUS) {
                for (let j = i + 1; j < stars.length; j++) {
                    const dx2 = stars[j].x - mouse.x;
                    const dy2 = stars[j].y - mouse.y;
                    if (Math.sqrt(dx2*dx2 + dy2*dy2) < LINE_RADIUS) {
                        const ddx = stars[i].x - stars[j].x;
                        const ddy = stars[i].y - stars[j].y;
                        const dist = Math.sqrt(ddx*ddx + ddy*ddy);
                        if (dist < 80) {
                            const opacity = (1 - dist / 80) * 0.35;
                            ctx.beginPath();
                            ctx.moveTo(stars[i].x, stars[i].y);
                            ctx.lineTo(stars[j].x, stars[j].y);
                            ctx.strokeStyle = `rgba(139,92,246,${opacity})`;
                            ctx.lineWidth   = 0.6;
                            ctx.stroke();
                        }
                    }
                }
            }
        }

        // ── Draw & update each star ───────────────────────
        stars.forEach(star => {
            // Distance to cursor
            const dx   = mouse.x - star.x;
            const dy   = mouse.y - star.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < ATTRACT_RADIUS && dist > 1) {
                // Gravity: accelerate toward cursor (stronger when closer)
                const force = (1 - dist / ATTRACT_RADIUS) * ATTRACT_FORCE;
                star.vx += (dx / dist) * force;
                star.vy += (dy / dist) * force;

                // Brighten stars near cursor
                star.alpha = Math.min(1, star.baseAlpha + (1 - dist / ATTRACT_RADIUS) * 0.6);
            } else {
                // Gently return alpha to base
                star.alpha += (star.baseAlpha - star.alpha) * 0.05;
                // Add gentle base drift damping so stars don't escape canvas permanently
                star.vx += (Math.random() - 0.5) * 0.01;
                star.vy += (Math.random() - 0.5) * 0.01;
            }

            // Speed cap
            const speed = Math.sqrt(star.vx * star.vx + star.vy * star.vy);
            if (speed > MAX_SPEED) {
                star.vx = (star.vx / speed) * MAX_SPEED;
                star.vy = (star.vy / speed) * MAX_SPEED;
            }

            // Subtle base drift friction to prevent infinite acceleration
            star.vx *= 0.99;
            star.vy *= 0.99;

            // Move
            star.x += star.vx;
            star.y += star.vy;

            // Wrapping edges
            if (star.x < -10)         star.x = width  + 10;
            if (star.x > width  + 10) star.x = -10;
            if (star.y < -10)         star.y = height + 10;
            if (star.y > height + 10) star.y = -10;

            // Twinkle
            const twinkle = 0.5 + 0.5 * Math.sin(time * 1.8 + star.pulseOffset);
            const finalAlpha = star.alpha * (0.7 + 0.3 * twinkle);

            // Draw star — larger glow for stars near cursor
            const r = dist < ATTRACT_RADIUS
                ? star.radius * (1 + (1 - dist / ATTRACT_RADIUS) * 1.2)
                : star.radius;

            ctx.beginPath();
            ctx.arc(star.x, star.y, r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${finalAlpha})`;
            ctx.fill();

            // Small glow halo for attracted stars
            if (dist < ATTRACT_RADIUS) {
                ctx.beginPath();
                ctx.arc(star.x, star.y, r * 2.5, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(139,92,246,${finalAlpha * 0.25})`;
                ctx.fill();
            }
        });

        requestAnimationFrame(draw);
    }

    draw();

    // ── Track mouse position ──────────────────────────────
    window.addEventListener("mousemove", e => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    // Reset when mouse leaves window
    window.addEventListener("mouseleave", () => {
        mouse.x = -9999;
        mouse.y = -9999;
    });

    // Resize
    window.addEventListener("resize", () => {
        width  = canvas.width  = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });
};

initSpaceBackground();


/*==================== CUSTOM CURSOR ====================*/
const cursorDot = document.querySelector("[data-cursor-dot]");
const cursorOutline = document.querySelector("[data-cursor-outline]");

// Only run cursor code for non-touch devices
if (window.matchMedia("(pointer: fine)").matches && cursorDot && cursorOutline) {
    window.addEventListener("mousemove", function(e) {
        const posX = e.clientX;
        const posY = e.clientY;

        cursorDot.style.left = `${posX}px`;
        cursorDot.style.top = `${posY}px`;

        // Add a slight delay for the outline for a smooth effect
        cursorOutline.animate({
            left: `${posX}px`,
            top: `${posY}px`
        }, { duration: 500, fill: "forwards" });
    });

    // Add hover effect states
    const hoverElements = document.querySelectorAll("a, button, input, textarea, .nav-btn, .service__card");
    hoverElements.forEach(el => {
        el.addEventListener("mouseenter", () => {
            cursorOutline.classList.add("cursor-hover");
        });
        el.addEventListener("mouseleave", () => {
            cursorOutline.classList.remove("cursor-hover");
        });
    });
}

/*==================== CARDS HOVER GLOW EFFECT ====================*/
document.querySelectorAll('.service__card').forEach(card => {
    card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
    });
});

/*==================== MAGNETIC BUTTONS ====================*/
const magneticButtons = document.querySelectorAll('.btn');

magneticButtons.forEach(btn => {
    // Optionally wrap button in a magnetic wrapper if not already
    // but here we just apply transform to the button itself
    btn.addEventListener('mousemove', e => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;

        btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
    });

    btn.addEventListener('mouseleave', () => {
        btn.style.transform = `translate(0px, 0px)`;
    });
});

/*==================== TOGGLE MENU ====================*/
const navMenu = document.getElementById('nav-menu');
const navToggle = document.getElementById('nav-toggle');
const navClose = document.getElementById('nav-close');

/* Validate if constant exists */
if(navToggle){
    navToggle.addEventListener('click', () => {
        navMenu.classList.add('show-menu');
    });
}

/* Validate if constant exists */
if(navClose){
    navClose.addEventListener('click', () => {
        navMenu.classList.remove('show-menu');
    });
}

/*==================== REMOVE MENU MOBILE ====================*/
const navLink = document.querySelectorAll('.nav__link');

function linkAction(){
    const navMenu = document.getElementById('nav-menu');
    // When we click on each nav__link, we remove the show-menu class
    navMenu.classList.remove('show-menu');
}
navLink.forEach(n => n.addEventListener('click', linkAction));


/*==================== CHANGE BACKGROUND HEADER ====================*/
function scrollHeader(){
    const header = document.getElementById('header');
    // When the scroll is greater than 50 viewport height, add the scroll-header class to the header tag
    if(this.scrollY >= 50) header.classList.add('scroll-header'); 
    else header.classList.remove('scroll-header');
}
window.addEventListener('scroll', scrollHeader);

/*==================== REMOVE SCROLL ACTIVE HIGHLIGHTER ====================*/
// We disabled scrollActive since we are moving to a multi-page architecture.
// Instead, we will highlight based on window.location.pathname.
function highlightCurrentPage() {
    const navLinks = document.querySelectorAll('.nav__link');
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';

    navLinks.forEach(link => {
        link.classList.remove('active-link');
        const linkHref = link.getAttribute('href');
        
        if (linkHref === currentPath) {
            link.classList.add('active-link');
        } else if (currentPath === '' && linkHref === 'index.html') {
            link.classList.add('active-link');
        }
    });
}
window.addEventListener('DOMContentLoaded', highlightCurrentPage);

/*==================== SCROLL REVEAL ANIMATIONS ====================*/
function reveal() {
    var reveals = document.querySelectorAll(".reveal");
  
    for (var i = 0; i < reveals.length; i++) {
        var windowHeight = window.innerHeight;
        var elementTop = reveals[i].getBoundingClientRect().top;
        var elementVisible = 100; // Element needs to be 100px in view to animate
  
        if (elementTop < windowHeight - elementVisible) {
            reveals[i].classList.add("active");
        }
    }
}
window.addEventListener("scroll", reveal);
// Trigger once on load
reveal();


/*==================== TESTIMONIAL SLIDER ====================*/
const testimonialWrapper = document.getElementById('testimonial-wrapper');
const slides = document.querySelectorAll('.testimonial__slide');
const prevBtn = document.querySelector('.prev-btn');
const nextBtn = document.querySelector('.next-btn');
const dots = document.querySelectorAll('.dot');

let currentIndex = 0;
const totalSlides = slides.length;

function updateSlider() {
    // Move wrapper
    testimonialWrapper.style.transform = `translateX(-${currentIndex * 100}%)`;
    
    // Update dots
    dots.forEach(dot => dot.classList.remove('active'));
    if(dots[currentIndex]) {
        dots[currentIndex].classList.add('active');
    }
}

if(nextBtn && prevBtn) {
    nextBtn.addEventListener('click', () => {
        currentIndex = (currentIndex + 1) % totalSlides;
        updateSlider();
    });

    prevBtn.addEventListener('click', () => {
        currentIndex = (currentIndex - 1 + totalSlides) % totalSlides;
        updateSlider();
    });

    // Option to click dots
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            currentIndex = index;
            updateSlider();
        });
    });
    
    // Auto slide optional:
    // setInterval(() => {
    //     currentIndex = (currentIndex + 1) % totalSlides;
    //     updateSlider();
    // }, 5000);
}


/*==================== CONTACT FORM VALIDATION ====================*/
const form = document.getElementById('contact-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const messageInput = document.getElementById('message');
const successMessage = document.getElementById('success-message');

if(form) {
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        let isValid = true;
        
        // Reset Error Messages
        const errorGroups = document.querySelectorAll('.form__group');
        errorGroups.forEach(group => group.classList.remove('error'));
        successMessage.style.display = 'none';

        // Validate Name
        if(nameInput.value.trim() === '') {
            nameInput.parentElement.classList.add('error');
            isValid = false;
        }

        // Validate Email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if(!emailRegex.test(emailInput.value.trim())) {
            emailInput.parentElement.classList.add('error');
            isValid = false;
        }

        // Validate Message
        if(messageInput.value.trim() === '') {
            messageInput.parentElement.classList.add('error');
            isValid = false;
        }

        // Success Action
        if(isValid) {
            successMessage.style.display = 'block';
            form.reset();
            // Here you would typically send data to a backend via fetch()
            setTimeout(() => {
                successMessage.style.display = 'none';
            }, 5000);
        }
    });
}

/*==================== GET IN TOUCH MODAL ====================*/
const modalBtns = document.querySelectorAll('.modal-btn');
const modal = document.getElementById('get-in-touch-modal');
const modalClose = document.getElementById('modal-close');

if (modal && modalClose && modalBtns.length > 0) {
    modalBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            modal.classList.add('active-modal');
        });
    });

    modalClose.addEventListener('click', () => {
        modal.classList.remove('active-modal');
    });

    // Close on outside click
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active-modal');
        }
    });
}
