class Produto {
  constructor(id, nome, preco, emoji, estoque, imagem) {
    this.id = id;
    this.nome = nome;
    this.preco = preco;
    this.emoji = emoji;
    this.estoque = estoque;
    this.imagem = imagem;
  }
}

const produtos = [
  new Produto(1, "Livro", 49, "📚", 10),
  new Produto(2, "Caderno", 18.9, "📓", 15),
  new Produto(3, "Mochila", 129.9, "🎒", 5),
  new Produto(4, "Fone de ouvido", 79.9, "🎧", 8),
  new Produto(5, "Calculadora", 35, "🧮", 6),
  new Produto(6, "Caneta", 3.5, "🖊️", 40),
  new Produto(7, "Régua", 6.5, "📏", 25),
  new Produto(8, "Tesoura", 12.9, "✂️", 12),
  new Produto(9, "Lápis de cor", 24.9, "🖍️", 18),
  new Produto(10, "Garrafa", 39.9, "🧴", 9)
];

const lista = document.getElementById("lista-produtos");
const semResultado = document.getElementById("sem-resultado");
const campoBusca = document.getElementById("busca");
const itensCarrinho = document.getElementById("itens-carrinho");
const carrinhoVazio = document.getElementById("carrinho-vazio");
const pagamento = document.getElementById("pagamento");
const botaoFinalizar = document.getElementById("finalizar");
const mensagem = document.getElementById("mensagem");

let carrinho = carregarCarrinho();
let termoBusca = "";

function formatarPreco(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function normalizar(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function buscarProduto(id) {
  return produtos.find(function (p) { return p.id === id; });
}

function restante(produto) {
  return produto.estoque - (carrinho[produto.id] || 0);
}

function carregarCarrinho() {
  try {
    const salvo = JSON.parse(localStorage.getItem("carrinho")) || {};
    const limpo = {};
    for (const id in salvo) {
      const produto = buscarProduto(Number(id));
      if (produto && salvo[id] > 0) {
        limpo[id] = Math.min(salvo[id], produto.estoque);
      }
    }
    return limpo;
  } catch (erro) {
    return {};
  }
}

function salvarCarrinho() {
  try {
    localStorage.setItem("carrinho", JSON.stringify(carrinho));
  } catch (erro) {
  }
}

function mostrarProdutos() {
  const filtrados = produtos.filter(function (p) {
    return normalizar(p.nome).includes(normalizar(termoBusca.trim()));
  });

  semResultado.hidden = filtrados.length > 0;

  lista.innerHTML = filtrados.map(function (p) {
    const sobra = restante(p);
    const esgotado = sobra <= 0;

    const figura = p.imagem
      ? `<img src="${p.imagem}" alt="${p.nome}" loading="lazy">`
      : `<span role="img" aria-label="${p.nome}">${p.emoji}</span>`;

    return `
      <article class="produto ${esgotado ? "esgotado" : ""}">
        <div class="figura">${figura}</div>
        <h3>${p.nome}</h3>
        <div class="preco">${formatarPreco(p.preco)}</div>
        <div class="estoque">${esgotado ? "Esgotado" : "Restam: " + sobra}</div>
        <button class="botao" data-id="${p.id}" ${esgotado ? "disabled" : ""}>
          ${esgotado ? "Esgotado" : "Adicionar ao carrinho"}
        </button>
      </article>`;
  }).join("");
}

function calcularSubtotal() {
  let soma = 0;
  for (const id in carrinho) {
    soma += buscarProduto(Number(id)).preco * carrinho[id];
  }
  return soma;
}

function mostrarCarrinho() {
  const ids = Object.keys(carrinho);
  const vazio = ids.length === 0;

  carrinhoVazio.hidden = !vazio;

  itensCarrinho.innerHTML = ids.map(function (id) {
    const p = buscarProduto(Number(id));
    const qtd = carrinho[id];
    return `
      <li class="item">
        <span>${p.emoji} ${p.nome}</span>
        <span class="item-preco">${formatarPreco(p.preco * qtd)}</span>
        <div class="qtd">
          <button class="mini" data-acao="menos" data-id="${id}" aria-label="Diminuir quantidade de ${p.nome}">−</button>
          <span aria-label="Quantidade">${qtd}</span>
          <button class="mini" data-acao="mais" data-id="${id}" aria-label="Aumentar quantidade de ${p.nome}" ${restante(p) <= 0 ? "disabled" : ""}>+</button>
          <button class="mini" data-acao="remover" data-id="${id}" aria-label="Remover ${p.nome}">🗑️</button>
        </div>
      </li>`;
  }).join("");

  const subtotal = calcularSubtotal();
  const desconto = pagamento.value === "pix" ? subtotal * 0.05 : 0;
  const total = subtotal - desconto;

  document.getElementById("subtotal").textContent = formatarPreco(subtotal);
  document.getElementById("desconto").textContent = formatarPreco(desconto);
  document.getElementById("total").textContent = formatarPreco(total);

  document.getElementById("parcelas").textContent =
    pagamento.value === "cartao" && !vazio
      ? "ou 3x de " + formatarPreco(total / 3) + " sem juros"
      : "";

  pagamento.disabled = vazio;
  botaoFinalizar.disabled = vazio || pagamento.value === "";
}

function atualizarTela() {
  mostrarProdutos();
  mostrarCarrinho();
  salvarCarrinho();
}

function alterarQuantidade(id, mudanca) {
  const produto = buscarProduto(id);
  const nova = (carrinho[id] || 0) + mudanca;

  if (nova <= 0) {
    delete carrinho[id];
  } else if (nova <= produto.estoque) {
    carrinho[id] = nova;
  }
  mensagem.textContent = "";
  atualizarTela();
}

function finalizarCompra() {
  for (const id in carrinho) {
    buscarProduto(Number(id)).estoque -= carrinho[id];
  }
  carrinho = {};
  pagamento.value = "";
  atualizarTela();
  mensagem.textContent = "Compra finalizada! Obrigado por comprar na Minha Loja.";
}

lista.addEventListener("click", function (e) {
  const botao = e.target.closest("button[data-id]");
  if (botao) alterarQuantidade(Number(botao.dataset.id), 1);
});

itensCarrinho.addEventListener("click", function (e) {
  const botao = e.target.closest("button[data-acao]");
  if (!botao) return;

  const id = Number(botao.dataset.id);
  if (botao.dataset.acao === "mais") alterarQuantidade(id, 1);
  if (botao.dataset.acao === "menos") alterarQuantidade(id, -1);
  if (botao.dataset.acao === "remover") alterarQuantidade(id, -carrinho[id]);
});

campoBusca.addEventListener("input", function () {
  termoBusca = campoBusca.value;
  mostrarProdutos();
});

pagamento.addEventListener("change", mostrarCarrinho);
botaoFinalizar.addEventListener("click", finalizarCompra);

atualizarTela();
