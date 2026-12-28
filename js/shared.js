// js/shared.js — Modular helper for shared HARVEST UI components
(function(window) {
  'use strict';

  var navLinks = [
    { id: 'home', label: 'HOME', href: 'index.html' },
    { id: 'about', label: 'ABOUT', href: 'about.html' },
    { id: 'journey', label: 'JOURNEY', href: 'journey.html' },
    { id: 'events', label: 'EVENTS', href: 'events.html' },
    { id: 'people', label: 'PEOPLE', href: 'people.html' },
    { id: 'gallery', label: 'GALLERY', href: 'gallery.html' },
    { id: 'collaborations', label: 'COLLABORATIONS', href: 'collaborations.html' },
    { id: 'contact', label: 'CONTACT', href: 'contact.html' }
  ];

  function initSymbols() {
    if (document.getElementById('harvest-symbols')) return;
    fetch('assets/svg/symbols.svg')
      .then(function(res) { return res.text(); })
      .then(function(svgText) {
        var div = document.createElement('div');
        div.id = 'harvest-symbols';
        div.style.display = 'none';
        div.innerHTML = svgText;
        document.body.insertBefore(div, document.body.firstChild);
      })
      .catch(function(err) {
        console.warn('SVG symbols could not load via fetch (local protocol):', err);
      });
  }

  function initNavbar(activePage, isHome) {
    var nav = document.querySelector('.navbar');
    if (!nav) return;

    if (isHome) {
      nav.classList.add('navbar--home');
    }

    var linksContainer = nav.querySelector('.navbar__links');
    if (linksContainer && linksContainer.children.length === 0) {
      navLinks.forEach(function(link) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = link.href;
        a.textContent = link.label;
        a.className = 'navbar__link' + (link.id === activePage ? ' active' : '');
        li.appendChild(a);
        linksContainer.appendChild(li);
      });
    }
  }

  function initSocialRail() {
    // If not already in DOM, could be injected or static in HTML
  }

  document.addEventListener('DOMContentLoaded', function() {
    initSymbols();
  });

  window.HarvestShared = {
    initSymbols: initSymbols,
    initNavbar: initNavbar,
    initSocialRail: initSocialRail,
    navLinks: navLinks
  };
})(window);
