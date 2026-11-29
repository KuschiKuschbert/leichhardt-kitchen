// Miniatures show the interaction for each option using fictional kitchen work.
function galleryTicketArt() {
  return `<div class="g-art g-art-ticket" aria-hidden="true">
    <div class="g-ticket">
      <div class="g-ticket-line"><b>Grill</b><span>01 / 05</span></div>
      <strong>Pack down</strong>
      <div class="g-ticket-job"><i></i>Wrap the grill fridge</div>
      <div class="g-ticket-foot">Next ${icon('arrow', 12)}</div>
    </div>
  </div>`;
}

function galleryBoardArt() {
  return `<div class="g-art g-art-board" aria-hidden="true">
    <div class="g-dispatch">
      <div class="g-dispatch-title">${icon('grid', 13)} Section board</div>
      <div class="g-lanes">
        <div><b>Grill</b><span>Pack down</span><span>Cleaning</span></div>
        <div><b>Pans</b><span>Wastage</span><span>Prep</span></div>
        <div><b>Hot larder</b><span>Orders</span></div>
      </div>
    </div>
  </div>`;
}

function galleryTrailArt() {
  return `<div class="g-art g-art-trail" aria-hidden="true">
    <div class="g-books">
      <span class="g-book-tail">Orders</span><span class="g-book-middle">Prep</span>
      <div class="g-book-front">
        <div class="g-book-title">${icon('book', 13)} Wastage</div>
        <div class="g-book-entry"><b>Grill</b><span>Roast pumpkin</span></div>
        <div class="g-book-route"><span>Night close</span>Prep ${icon('arrow', 12)}</div>
      </div>
    </div>
  </div>`;
}

function galleryStockArt() {
  return `<div class="g-art g-art-stock" aria-hidden="true">
    <div class="g-stock">
      <div class="g-stock-item">${icon('pen', 12)} Roast pumpkin</div>
      <div class="g-stock-branch"></div>
      <div class="g-destinations">
        <span>${icon('waste', 14)}Wastage</span><span>${icon('prep', 14)}Prep</span><span>${icon('orders', 14)}Orders</span>
      </div>
    </div>
  </div>`;
}

function galleryGuideArt() {
  return `<div class="g-hero-stage" aria-hidden="true">
    <div class="g-guide">
      <div class="g-guide-bar"><b>${icon('moon', 17)} Night close</b><span>${icon('section', 13)} Grill</span></div>
      <div class="g-guide-interior">
        <div class="g-index">
          <span class="g-index-line g-checked">${icon('checkcircle', 14)} Pack down</span>
          <span class="g-index-line g-checked">${icon('checkcircle', 14)} Cleaning</span>
          <span class="g-index-line g-current">${icon('waste', 14)} Wastage</span>
          <span class="g-index-line">${icon('prep', 14)} Tomorrow’s prep</span>
          <span class="g-index-line">${icon('orders', 14)} Order requests</span>
        </div>
        <div class="g-working">
          <span class="g-micro">Grill · Step 3 of 5</span>
          <strong>Wastage</strong>
          <small>Item</small><span class="g-input-look">Roast pumpkin</span>
          <div class="g-guide-route">Open Wastage ${icon('arrow', 12)}</div>
        </div>
      </div>
    </div>
  </div>`;
}

function galleryHTML() {
  const options = [
    ['A', 'Follow one question at a time. Use Back and Next to work through the close.', galleryTicketArt],
    ['B', 'Pick an open job from any section. Two cooks can start in different lanes.', galleryBoardArt],
    ['C', 'Work in the usual books. Follow the close from one book to the next.', galleryTrailArt],
    ['D', 'Start with an ingredient on the bench. Choose where it goes and save each entry separately.', galleryStockArt]
  ];
  const cards = options.map(([key, description, art]) => `<a class="g-option" href="#${key}" aria-labelledby="g-name-${key}" aria-describedby="g-copy-${key}">
    ${art()}
    <div class="g-option-body">
      <div class="g-option-heading"><span class="g-key" aria-hidden="true">${key}</span><h3 id="g-name-${key}">${esc(designs[key].name)}</h3></div>
      <p id="g-copy-${key}">${esc(description)}</p>
      <span class="g-open">Open preview ${icon('arrow', 16)}</span>
    </div>
  </a>`).join('');

  return `<div class="gallery">
    <header class="g-mast">
      <div class="g-brand"><span class="g-monogram" aria-hidden="true">KB</span><span>Leichhardt Kitchen Book</span></div>
      <span class="g-study">Design review</span>
    </header>
    <div class="g-main">
      <div class="g-intro">
        <h1>The night close</h1>
        <p>Try five ways to close the kitchen after dinner. Each preview opens on Home with a fictional Sunday service.</p>
      </div>
      <a class="g-feature" href="#M" aria-labelledby="g-feature-title" aria-describedby="g-feature-copy">
        <div class="g-feature-copy">
          <span class="g-feature-kicker"><span class="g-key" aria-hidden="true">M</span>Combined design</span>
          <h2 id="g-feature-title">${esc(designs.M.name)}</h2>
          <p id="g-feature-copy">Choose your section, see its five steps and take one job at a time. Return to the regular books when a docket comes in.</p>
          <span class="g-feature-open">Try the combined design ${icon('arrow', 19)}</span>
        </div>
        ${galleryGuideArt()}
      </a>
      <p class="g-revision"><a href="transition.html">Try the guided close with an admin-set service time →</a></p>
      <section class="g-options" aria-labelledby="g-options-title">
        <h2 id="g-options-title">Four ways through the close</h2>
        <div class="g-cards">${cards}</div>
      </section>
    </div>
  </div>`;
}
