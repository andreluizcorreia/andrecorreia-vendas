(() => {
  const form = document.getElementById('calc-solucoes');
  if (!form || !window.Moeda) return;

  const { ticket, contatos, horas } = form.elements;
  const linhas = [...form.querySelectorAll('[data-grupo]')];
  const padroes = new Map(['BRL', 'EUR', 'USD'].map((codigo, i) => [codigo, ticket.dataset.padrao.split('|')[i]]));
  const tickets = new Map();
  const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  let moeda = Moeda.cod;

  const numero = (campo) => Math.min(Number(campo.max), Math.max(0, campo.valueAsNumber || 0));

  function atualizar() {
    const contatosNoMes = numero(contatos);
    const horasNoMes = numero(horas) * 4;
    const ticketMedio = numero(ticket);
    const melhores = { atracao: 0, vendas: 0, rotina: 0 };

    for (const linha of linhas) {
      const grupo = linha.dataset.grupo;
      const rotina = grupo === 'rotina';
      const jaUsa = linha.querySelector('input').checked;
      const impacto = linha.querySelector('[data-impacto]');
      const unidade = linha.querySelector('[data-unidade]');
      if (jaUsa) {
        impacto.textContent = 'Já uso';
        unidade.textContent = '';
        continue;
      }

      const pontos = Number(linha.dataset.taxa) / 100;
      const estimativa = pontos * (rotina ? horasNoMes : contatosNoMes);
      melhores[grupo] = Math.max(melhores[grupo], estimativa);
      impacto.textContent = rotina ? decimal.format(estimativa) + ' h' : Moeda.fmt(estimativa * ticketMedio);
      unidade.textContent = rotina ? 'a recuperar por mês' : 'brutos por mês';
    }

    const vendas = melhores.atracao + melhores.vendas;
    const vendasTexto = decimal.format(vendas);
    const tempoTexto = decimal.format(melhores.rotina) + ' h/mês';
    form.querySelector('[data-vendas]').textContent = vendasTexto + (vendasTexto === '1' ? ' venda/mês' : ' vendas/mês');
    form.querySelector('[data-tarefas]').textContent = tempoTexto + ' em tarefas que poderiam ser poupadas';
    form.querySelector('[data-receita]').textContent = Moeda.fmt(vendas * ticketMedio) + '/mês';
    form.querySelector('[data-tempo]').textContent = tempoTexto + ' de volta para a equipe';
  }

  ticket.value = padroes.get(moeda);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', atualizar);
  document.addEventListener('moeda:alterada', () => {
    if (moeda !== Moeda.cod) {
      tickets.set(moeda, ticket.value);
      moeda = Moeda.cod;
      ticket.value = tickets.get(moeda) ?? padroes.get(moeda);
    }
    atualizar();
  });
  atualizar();
})();
