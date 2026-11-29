
(function() {
  const root = document.documentElement;
  const toolbar = document.getElementById('painelAcessibilidade');
  const toggleAccess = document.getElementById('toggleAccess');
  toggleAccess.addEventListener('click', () => {
    const expanded = toolbar.classList.toggle('is-open');
    toggleAccess.setAttribute('aria-expanded', String(expanded));
    toggleAccess.setAttribute('aria-label', expanded ? 'Fechar ferramentas de acessibilidade' : 'Abrir ferramentas de acessibilidade');
  });
  document.addEventListener('pointerdown', (event) => {
    if (!toolbar.contains(event.target) && toolbar.classList.contains('is-open')) {
      toolbar.classList.remove('is-open');
      toggleAccess.setAttribute('aria-expanded', 'false');
      toggleAccess.setAttribute('aria-label', 'Abrir ferramentas de acessibilidade');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toolbar.classList.contains('is-open')) {
      toolbar.classList.remove('is-open');
      toggleAccess.setAttribute('aria-expanded', 'false');
      toggleAccess.setAttribute('aria-label', 'Abrir ferramentas de acessibilidade');
      toggleAccess.focus();
    }
  });
  let scale = 1;
  const status = document.getElementById('speechStatus');

  function applyScale() {
    root.style.setProperty('--font-scale', scale.toFixed(2));
  }
  document.getElementById('fontUp').addEventListener('click', () => {
    scale = Math.min(1.35, scale + 0.1); applyScale();
  });
  document.getElementById('fontDown').addEventListener('click', () => {
    scale = Math.max(0.9, scale - 0.1); applyScale();
  });
  document.getElementById('fontReset').addEventListener('click', () => {
    scale = 1; applyScale();
  });
  document.getElementById('contrast').addEventListener('click', (e) => {
    document.body.classList.toggle('high-contrast');
    const on = document.body.classList.contains('high-contrast');
    e.currentTarget.setAttribute('aria-pressed', String(on));
    e.currentTarget.textContent = on ? '◐  Desativar alto contraste' : '◐  Ativar alto contraste';
  });

  document.getElementById('speak').addEventListener('click', () => {
    if (!('speechSynthesis' in window)) {
      status.textContent = 'A leitura em voz não é suportada por este navegador.';
      return;
    }
    speechSynthesis.cancel();
    const content = document.getElementById('conteudo');
    const text = Array.from(content.querySelectorAll('h1,h2,h3,p,li,summary')).filter(el => !el.closest('.carousel-slide:not(.active)') && !el.closest('[hidden]')).map(el => el.textContent.trim()).join('. ');
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'pt-BR';
    utter.rate = 0.95;
    utter.onstart = () => status.textContent = 'Leitura em voz iniciada.';
    utter.onend = () => status.textContent = 'Leitura em voz finalizada.';
    speechSynthesis.speak(utter);
  });
  document.getElementById('stopSpeak').addEventListener('click', () => {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    status.textContent = 'Leitura em voz interrompida.';
  });
})();

;

(function () {
  const slides = Array.from(document.querySelectorAll('.carousel-slide'));
  const dotsWrap = document.getElementById('carouselDots');
  const counter = document.getElementById('carouselCounter');
  const prev = document.getElementById('prevSlide');
  const next = document.getElementById('nextSlide');
  const carousel = document.querySelector('.carousel');

  if (!slides.length || !dotsWrap || !counter || !prev || !next || !carousel) return;

  let current = 0;
  let touchStartX = null;
  let touchStartY = null;
  let pending = null;

  slides.forEach((slide, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.textContent = String(i + 1);
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Ir para o card ${i + 1}`);
    dot.setAttribute('aria-controls', slide.id);
    dot.addEventListener('click', () => showSlide(i));
    dotsWrap.appendChild(dot);
  });

  const track = carousel.querySelector('.carousel-track');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let turning = false;

  function commitSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle('active', active);
      if (!active && slide.contains(document.activeElement)) next.focus();
      slide.hidden = !active;
      slide.setAttribute('aria-hidden', String(!active));
      if ('inert' in slide) slide.inert = !active;
    });
    Array.from(dotsWrap.children).forEach((dot, i) => {
      const active = i === current;
      dot.setAttribute('aria-selected', String(active));
      dot.tabIndex = active ? 0 : -1;
    });
    counter.textContent = `Card ${current + 1} de ${slides.length}`;
  }

  async function showSlide(index) {
    const target = (index + slides.length) % slides.length;
    if (turning) { pending = index; return; }
    if (target === current && !slides[current].hidden) return;
    if (reduceMotion.matches || !('animate' in Element.prototype) || slides[current].hidden) {
      commitSlide(target);
      return;
    }
    turning = true;
    const outgoing = slides[current];
    const direction = (index === current - 1 || (current === 0 && index === -1)) ? -1 : 1;
    const naturalHeight = track.getBoundingClientRect().height;
    track.style.minHeight = `${naturalHeight}px`;
    carousel.classList.add('is-page-turning');
    try {
      const leave = outgoing.animate([
        {transform:'perspective(1600px) rotateY(0deg) translateX(0)',opacity:1,filter:'brightness(1)'},
        {transform:`perspective(1600px) rotateY(${direction * -61}deg) translateX(${direction * -12}px)`,opacity:.15,filter:'brightness(.82)'}
      ],{duration:340,easing:'cubic-bezier(.55,.05,.65,.4)',fill:'forwards'});
      await leave.finished;
      leave.cancel();
      commitSlide(target);
      const incoming = slides[current];
      const enter = incoming.animate([
        {transform:`perspective(1600px) rotateY(${direction * 61}deg) translateX(${direction * 12}px)`,opacity:.18,filter:'brightness(.84)'},
        {transform:'perspective(1600px) rotateY(0deg) translateX(0)',opacity:1,filter:'brightness(1)'}
      ],{duration:410,easing:'cubic-bezier(.17,.75,.24,1)',fill:'forwards'});
      await enter.finished;
      enter.cancel();
    } catch (error) {
      // Uma interrupção da animação não impede a navegação.
      commitSlide(target);
    } finally {
      carousel.classList.remove('is-page-turning');
      track.style.minHeight = '';
      turning = false;
      if (pending !== null) { const queued = pending; pending = null; showSlide(queued); }
    }
  }

  prev.addEventListener('click', () => showSlide(current - 1));
  next.addEventListener('click', () => showSlide(current + 1));

  carousel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(current - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(current + 1);
    }
    if (event.key === 'Home') {
      event.preventDefault();
      showSlide(0);
    }
    if (event.key === 'End') {
      event.preventDefault();
      showSlide(slides.length - 1);
    }
  });

  carousel.addEventListener('touchstart', (event) => {
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });

  carousel.addEventListener('touchend', (event) => {
    if (touchStartX === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) > 50 && Math.abs(delta) > Math.abs(event.changedTouches[0].clientY - touchStartY) * 1.3) {
      showSlide(delta < 0 ? current + 1 : current - 1);
    }
    touchStartX = null;
  }, { passive: true });

  carousel.addEventListener('touchcancel', () => { touchStartX = null; }, {passive:true});
  commitSlide(0);
})();

;

(function(){
  'use strict';
  const modal=document.getElementById('carouselLightbox');
  const image=document.getElementById('lightboxImage');
  const title=document.getElementById('carouselLightboxTitle');
  const viewport=document.getElementById('lightboxViewport');
  const closeBtn=document.getElementById('lightboxClose');
  const plus=document.getElementById('lightboxZoomIn');
  const minus=document.getElementById('lightboxZoomOut');
  let opener=null, zoom=1;
  const background = Array.from(document.body.children).filter(el => el !== modal && !['SCRIPT','STYLE'].includes(el.tagName));
  const priorInert = new Map();
  function setZoom(value){
    zoom=Math.max(1,Math.min(3,value));
    const w=image.naturalWidth, h=image.naturalHeight;
    if(w&&h){const fit=Math.min(viewport.clientWidth/w,viewport.clientHeight/h,1);image.style.width=Math.round(w*fit*zoom)+'px';image.style.height=Math.round(h*fit*zoom)+'px';}
    plus.disabled=zoom>=3;
    minus.disabled=zoom<=1;
  }
  function openZoom(img){
    opener=img;
    const slide=img.closest('.carousel-slide, .inclusion-space');
    const heading=slide && slide.querySelector('.slide-header h2, h2');
    title.textContent=heading ? heading.textContent.trim() : 'Imagem ampliada';
    image.src=img.currentSrc||img.src;
    image.alt=img.alt||title.textContent;
    modal.hidden=false;
    background.forEach(el=>{priorInert.set(el,el.inert);el.inert=true;});
    document.body.classList.add('lightbox-open');
    setZoom(1);
    viewport.scrollTop=0;viewport.scrollLeft=0;
    closeBtn.focus();
  }
  function closeZoom(){
    if(modal.hidden)return;
    modal.hidden=true;
    background.forEach(el=>{el.inert=priorInert.get(el)||false;});priorInert.clear();
    document.body.classList.remove('lightbox-open');
    image.removeAttribute('src');
    if(opener && opener.isConnected)opener.focus();
  }
  document.querySelectorAll('.zoomable-card-image').forEach(img=>{
    img.addEventListener('click',()=>openZoom(img));
    img.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();openZoom(img);}
    });
  });
  image.addEventListener('load',()=>setZoom(zoom));
  window.addEventListener('resize',()=>{if(!modal.hidden)setZoom(zoom);});
  closeBtn.addEventListener('click',closeZoom);
  plus.addEventListener('click',()=>setZoom(Math.round((zoom+.25)*100)/100));
  minus.addEventListener('click',()=>setZoom(Math.round((zoom-.25)*100)/100));
  viewport.addEventListener('click',event=>{if(event.target===viewport)closeZoom();});
  modal.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeZoom();return;}
    if(event.key==='Tab'){
      const controls=[minus,plus,closeBtn].filter(el=>!el.disabled);
      const i=controls.indexOf(document.activeElement);
      if(event.shiftKey&&i===0){event.preventDefault();controls[controls.length-1].focus();}
      else if(!event.shiftKey&&i===controls.length-1){event.preventDefault();controls[0].focus();}
    }
  });
})();

;

/* Quatro exemplos educativos: interação iniciada somente por ação do visitante. */
(() => {
  const data = {
    comunicacao: {title:'Informações apresentadas de uma única maneira', problem:'Quando a comunicação não considera diferentes necessidades, estudantes podem ficar sem acesso à informação.', solution:'Oferecer explicações claras e diferentes formatos — texto, áudio, imagens e Libras quando necessário — amplia o acesso à informação.'},
    materiais: {title:'Uma única forma de acessar o conteúdo', problem:'Materiais sem alternativas acessíveis podem dificultar o estudo e a autonomia.', solution:'Planejar materiais com leitura facilitada, formatos digitais acessíveis e recursos de apoio oferece mais caminhos para aprender.'},
    atitudes: {title:'Decidir pelo estudante sem escutá-lo', problem:'Supor o que alguém consegue fazer, sem perguntar, pode limitar suas oportunidades.', solution:'Escutar a pessoa, reconhecer suas escolhas e evitar julgamentos cria condições de respeito e participação.'},
    participacao: {title:'Uma atividade com um único jeito de participar', problem:'Quando toda a turma precisa responder ou demonstrar aprendizagem da mesma forma, algumas barreiras podem permanecer invisíveis.', solution:'Permitir diferentes modos de expressão e participação, com objetivos pedagógicos claros, fortalece a equidade.'}
  };
  const root=document.getElementById('transformar-barreiras');
  if(!root)return;
  const stage=root.querySelector('#barrierStage');
  const title=root.querySelector('#barrierSituation');
  const description=root.querySelector('#barrierDescription');
  const status=root.querySelector('#barrierStatus');
  const result=root.querySelector('#barrierResult');
  const transform=root.querySelector('#barrierTransform');
  const choices=Array.from(root.querySelectorAll('.barrier-choice'));
  let selected='comunicacao';
  function choose(key){
    if(!Object.prototype.hasOwnProperty.call(data,key))return;
    selected=key;stage.dataset.state='blocked';
    choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.barrier===key)));
    title.textContent=data[key].title;description.textContent=data[key].problem;
    status.textContent='BARREIRA IDENTIFICADA';result.hidden=true;result.textContent='';
    transform.textContent='✦  Ver como transformar';transform.setAttribute('aria-pressed','false');
  }
  choices.forEach(button=>button.addEventListener('click',()=>choose(button.dataset.barrier)));
  transform.addEventListener('click',()=>{
    const solved=stage.dataset.state==='solved';
    if(solved){choose(selected);return;}
    stage.dataset.state='solved';status.textContent='CAMINHO PARA A INCLUSÃO';
    result.textContent=data[selected].solution;result.hidden=false;
    transform.textContent='↻  Rever a barreira';transform.setAttribute('aria-pressed','true');
  });
  choose(selected);
})();

;
(()=>{const root=document.getElementById('o-que-fazer');if(!root)return;const buttons=Array.from(root.querySelectorAll('button.today-disclosure'));const syncState=(activeButton=null)=>{buttons.forEach(button=>{const active=button===activeButton;button.setAttribute('aria-expanded',String(active));const panel=document.getElementById(button.getAttribute('aria-controls'));if(panel)panel.hidden=!active;const card=button.closest('.today-card');if(card)card.classList.toggle('is-active',active);});};buttons.forEach(button=>button.addEventListener('click',()=>{const opening=button.getAttribute('aria-expanded')!=='true';syncState(opening?button:null);}));syncState(null);})();
;

/* Luz localizada, somente para ponteiro preciso e sem movimento reduzido. */
(() => {
 const cards = document.querySelectorAll('#o-que-fazer .today-card');
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 cards.forEach(card => {
   card.addEventListener('pointermove', e => {
     if (motion.matches || e.pointerType !== 'mouse' || document.body.classList.contains('high-contrast')) return;
     const r = card.getBoundingClientRect();
     card.style.setProperty('--light-x', `${e.clientX-r.left}px`);
     card.style.setProperty('--light-y', `${e.clientY-r.top}px`);
   }, {passive:true});
   card.addEventListener('pointerleave', () => {
     card.style.removeProperty('--light-x'); card.style.removeProperty('--light-y');
   });
 });
})();

;

(()=>{
 const button=document.getElementById('bannerMotionToggle');
 const image=document.querySelector('.school-banner .banner-animated');
 if(!button||!image)return;
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const sources=["imagens/animacao/quadro-01.webp","imagens/animacao/quadro-02.webp","imagens/animacao/quadro-03.webp","imagens/animacao/quadro-04.webp","imagens/animacao/quadro-05.webp","imagens/animacao/quadro-06.webp","imagens/animacao/quadro-07.webp","imagens/animacao/quadro-08.webp","imagens/animacao/quadro-09.webp","imagens/animacao/quadro-10.webp","imagens/animacao/quadro-11.webp","imagens/animacao/quadro-12.webp"];
 const frames=sources.map(src=>{const i=new Image();i.src=src;return i;});
 let playing=false, timer=null, index=0, manual=false, ready=false;
 const update=()=>{document.body.classList.toggle('banner-motion-playing',playing);button.setAttribute('aria-pressed',String(!playing));button.textContent=playing?'Pausar animação do cabeçalho':'Iniciar animação do cabeçalho';};
 const tick=()=>{if(!playing||!ready)return;index=(index+1)%frames.length;image.src=frames[index].src;timer=setTimeout(tick,1067);};
 const setPlaying=value=>{playing=value;clearTimeout(timer);timer=null;update();if(playing&&ready){index=0;image.src=frames[0].src;timer=setTimeout(tick,1067);}};
 const auto=()=>{if(!manual)setPlaying(!preference.matches&&!document.body.classList.contains('high-contrast'));};
 button.addEventListener('click',()=>{manual=true;setPlaying(!playing);});
 preference.addEventListener('change',()=>{manual=false;auto();});
 new MutationObserver(()=>{if(document.body.classList.contains('high-contrast')&&playing){manual=false;setPlaying(false);}else if(!document.body.classList.contains('high-contrast')&&!manual&&!playing)auto();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 Promise.all(frames.map(frame=>frame.decode())).then(()=>{ready=true;if(playing)setPlaying(true);}).catch(()=>{/* O GIF original permanece como alternativa. */});
 auto();
})();
