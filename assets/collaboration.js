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

      const button = form.querySelector('[type="submit"]');
      const status = form.querySelector('[data-status]');
      const config = form.dataset;

      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled || !form.reportValidity()) return;

        const choice = type.selectedOptions[0];
        const payload = {
          ...Object.fromEntries(new FormData(form)),
          collaboration_type: choice.text,
          collaboration_kind: choice.dataset.kind,
          question: choice.dataset.question,
          section_id: config.sectionId,
          template_file: config.templateFile,
          locale: config.locale,
          page_url: window.location.origin + window.location.pathname
        };

        button.disabled = true;
        form.setAttribute('aria-busy', 'true');
        status.hidden = true;
        try {
          if (!config.apiUrl) throw new Error('Missing email API');
          const response = await fetch(config.apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!response.ok || (await response.json()).success !== true) {
            throw new Error('Proposal delivery failed');
          }

          form.reset();
          answers.clear();
          previousType = undefined;
          updateFields();
          status.textContent = config.success;
          status.setAttribute('role', 'status');
        } catch {
          status.textContent = config.error;
          status.setAttribute('role', 'alert');
        } finally {
          form.removeAttribute('aria-busy');
          button.disabled = false;
          status.hidden = false;
          status.focus();
        }
      });
      button.disabled = false;
    }
  });
}
