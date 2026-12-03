(() => {
  const form = document.getElementById('calc-solucoes');
  if (!form || !window.Moeda) return;
  const linhas = [...form.querySelectorAll('[data-solucao]')];
  const monetarios = [...form.querySelectorAll('[data-valor]')];
  const porMoeda = new Map();
  let moeda = Moeda.cod;
  const seguro = (campo) => Math.min(Number(campo.max), Math.max(0, campo.valueAsNumber || 0));

  function atualizar() {
    let faltam = 0, pedidos = 0, horas = 0;
    for (const linha of linhas) {
      const ativo = linha.querySelector('input[type="checkbox"]').checked;
      const pedidosSolucao = linha.querySelector('[data-pedidos]');
      const horasSolucao = linha.querySelector('[data-horas]');
      pedidosSolucao.disabled = horasSolucao.disabled = ativo;
      if (ativo) continue;
      faltam += 1;
      pedidos += seguro(pedidosSolucao);
      horas += seguro(horasSolucao);
    }
    const oportunidade = pedidos * seguro(form.elements.conversao) / 100 * seguro(form.elements.lucro) +
      horas * seguro(form.elements.hora);
    form.querySelector('[data-perda]').textContent = Moeda.fmt(oportunidade);
    form.querySelector('[data-ganho]').textContent = Moeda.fmt(faltam ? oportunidade - seguro(form.elements.custo) : 0);
  }

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', atualizar);
  document.addEventListener('moeda:alterada', () => {
    if (moeda !== Moeda.cod) {
      porMoeda.set(moeda, monetarios.map((campo) => campo.value));
      moeda = Moeda.cod;
      monetarios.forEach((campo, i) => { campo.value = porMoeda.get(moeda)?.[i] ?? ''; });
    }
    atualizar();
  });
  atualizar();
})();
