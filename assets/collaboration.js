if (!customElements.get('helios-collaboration')) {
  customElements.define('helios-collaboration', class extends HTMLElement {
    connectedCallback() {
      if (this.initialized) return;
      this.initialized = true;

      const form = this.querySelector('form');
      const type = form.querySelector('[data-type]');
      const country = form.querySelector('[data-country]');
      const followup = form.querySelector('[data-followup]');
      const answer = followup.querySelector('input');
      const arrival = form.querySelector('[data-arrival]');
      const departure = form.querySelector('[data-departure]');
      const answers = new Map();
      let previousType;

      const updateFields = () => {
        const { kind, question } = type.selectedOptions[0].dataset;
        if (type.value !== previousType) {
          if (previousType) answers.set(previousType, answer.value);
          previousType = type.value;
          answer.value = answers.get(previousType) || '';
          followup.querySelector('span').textContent = question || '';
          followup.hidden = answer.disabled = !question;
        }

        const international = country.value && !/^(VN|Viet\s?Nam|Việt Nam)$/i.test(country.value);
        const visiting = international && (kind === 'travel' || kind === 'content');
        for (const date of [arrival, departure]) {
          date.closest('[data-visit]').hidden = date.disabled = !visiting;
        }
        departure.min = arrival.value;
      };

      this.querySelectorAll('[data-choice]').forEach(link => {
        link.addEventListener('click', () => {
          type.value = link.dataset.choice;
          updateFields();
        });
      });
      type.addEventListener('change', updateFields);
      country.addEventListener('change', updateFields);
      arrival.addEventListener('input', updateFields);
      updateFields();

      form.addEventListener('formdata', event => {
        const lines = [];
        form.querySelectorAll('[data-note]').forEach(label => {
          const field = label.control;
          if (field.disabled || !field.value.trim()) return;
          const value = field.tagName === 'SELECT' ? field.selectedOptions[0].text : field.value.trim();
          const title = label.querySelector('span').textContent.trim();
          lines.push(title + (title.endsWith('?') ? ' ' : ': ') + value);
        });
        event.formData.set(form.querySelector('textarea').name, lines.join('\n'));
      });
    }
  });
}
