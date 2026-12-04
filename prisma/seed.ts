import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const UFS: [string, string][] = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"], ["BA", "Bahia"], ["CE", "Ceará"],
  ["DF", "Distrito Federal"], ["ES", "Espírito Santo"], ["GO", "Goiás"], ["MA", "Maranhão"], ["MT", "Mato Grosso"],
  ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"], ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"],
  ["PE", "Pernambuco"], ["PI", "Piauí"], ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"],
  ["RS", "Rio Grande do Sul"], ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"], ["SP", "São Paulo"],
  ["SE", "Sergipe"], ["TO", "Tocantins"],
];

const CATEGORIES: Record<string, string[]> = {
  Cabelos: ["Shampoo", "Condicionador", "Máscara", "Coloração", "Finalizadores"],
  Maquiagem: ["Rosto", "Olhos", "Lábios"],
  Skincare: ["Limpeza", "Hidratação", "Protetor Solar"],
  Perfumaria: ["Feminino", "Masculino"],
  Tratamentos: ["Capilar", "Facial", "Corporal"],
  Estética: ["Depilação", "Massagem"],
  "Bem-Estar": [],
  "Cuidado Pessoal": [],
  Acessórios: ["Escovas e Pentes", "Toucas"],
  Equipamentos: ["Secadores", "Pranchas", "Modeladores"],
  Serviços: [],
};

const BRANDS = ["Bella Raiz", "Fio de Ouro", "Nativa Pro", "Lumière", "Açaí Care", "Studio Mix", "Outlet"];

async function main() {
  console.log("Seed: estados");
  for (const [uf, name] of UFS) await db.state.upsert({ where: { uf }, create: { uf, name }, update: {} });
  const sp = await db.state.findUniqueOrThrow({ where: { uf: "SP" } });
  if (!(await db.city.count())) {
    await db.city.createMany({
      data: ["São Paulo", "Campinas", "Santos", "Ribeirão Preto"].map((name) => ({ name, stateId: sp.id })),
    });
  }

  console.log("Seed: categorias e marcas");
  let order = 0;
  for (const [parent, children] of Object.entries(CATEGORIES)) {
    const p = await db.category.upsert({
      where: { slug: slug(parent) },
      create: { name: parent, slug: slug(parent), sortOrder: order++, featured: ["Skincare", "Tratamentos", "Cuidado Pessoal"].includes(parent) },
      update: {},
    });
    let co = 0;
    for (const c of children) {
      await db.category.upsert({
        where: { slug: slug(`${parent}-${c}`) },
        create: { name: c, slug: slug(`${parent}-${c}`), parentId: p.id, sortOrder: co++ },
        update: {},
      });
    }
  }
  for (const b of BRANDS) await db.brand.upsert({ where: { slug: slug(b) }, create: { name: b, slug: slug(b) }, update: {} });

  console.log("Seed: planos");
  if (!(await db.membershipPlan.count())) {
    await db.membershipPlan.createMany({
      data: [
        { title: "Grátis", numberOfAds: 10, durationDays: 30, price: 0, isFree: true, sortOrder: 0, features: ["Até 10 produtos", "Painel do lojista"] },
        { title: "Programa Destaque de Produto", numberOfAds: 100, durationDays: 30, price: 50, sortOrder: 1, features: ["Até 100 produtos", "Produtos em destaque"] },
        { title: "Foco", numberOfAds: null, durationDays: 30, price: 97, isPopular: true, sortOrder: 2, features: ["Produtos ilimitados", "Destaque na home", "Suporte prioritário"] },
      ],
    });
  }

  console.log("Seed: usuários");
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@beautyhub.test";
  const adminPass = process.env.SEED_ADMIN_PASSWORD ?? "admin12345";
  const admin = await db.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail, passwordHash: await bcrypt.hash(adminPass, 10), firstName: "Admin", lastName: "Marketplace",
      slug: "admin-marketplace", role: "ADMIN", emailVerified: true,
    },
    update: {},
  });

  const shopsData = [
    { name: "Raiz Store", desc: "Produtos capilares profissionais e acessórios." },
    { name: "Pele Viva Cosméticos", desc: "Skincare e tratamentos faciais." },
    { name: "Studio Pro Equipamentos", desc: "Equipamentos para salões e estética." },
  ];
  const shops = [];
  for (const [i, s] of shopsData.entries()) {
    const email = `loja${i + 1}@beautyhub.test`;
    const u = await db.user.upsert({
      where: { email },
      create: {
        email, passwordHash: await bcrypt.hash("loja12345", 10), firstName: s.name, lastName: "",
        slug: slug(s.name), role: "VENDOR", emailVerified: true, stateId: sp.id,
      },
      update: {},
    });
    const shop = await db.shop.upsert({
      where: { userId: u.id },
      create: { userId: u.id, name: s.name, slug: slug(s.name), description: s.desc, status: "APPROVED", zipCode: "01001-000" },
      update: {},
    });
    shops.push(shop);
  }
  await db.user.upsert({
    where: { email: "cliente@beautyhub.test" },
    create: {
      email: "cliente@beautyhub.test", passwordHash: await bcrypt.hash("cliente12345", 10), firstName: "Cliente",
      lastName: "Teste", slug: "cliente-teste", role: "MEMBER", emailVerified: true,
    },
    update: {},
  });

  console.log("Seed: produtos");
  if (!(await db.product.count())) {
    const cats = await db.category.findMany();
    const brands = await db.brand.findMany();
    const bySlug = (s: string) => cats.find((c) => c.slug === s)!;
    const items: [string, string, number, number | null, number][] = [
      ["Shampoo Hidratação Profunda 300ml", "cabelos-shampoo", 49.9, 39.9, 0],
      ["Condicionador Reconstrução 300ml", "cabelos-condicionador", 52.9, null, 0],
      ["Máscara Nutritiva Óleo de Argan 500g", "cabelos-mascara", 89.9, 69.9, 0],
      ["Tonalizante Banho de Brilho 100g", "cabelos-coloracao", 45.99, null, 0],
      ["Leave-in Termoprotetor 150ml", "cabelos-finalizadores", 39.9, 29.9, 0],
      ["Óleo Reparador de Pontas 60ml", "cabelos-finalizadores", 34.9, null, 0],
      ["Kit Cronograma Capilar 4 itens", "tratamentos-capilar", 199.9, 149.9, 0],
      ["Ampola de Tratamento Intensivo 15ml", "tratamentos-capilar", 19.9, null, 0],
      ["Sérum Vitamina C 30ml", "skincare-hidratacao", 119.9, 89.9, 1],
      ["Gel de Limpeza Facial 150ml", "skincare-limpeza", 59.9, null, 1],
      ["Protetor Solar FPS 50 Toque Seco", "skincare-protetor-solar", 79.9, 64.9, 1],
      ["Hidratante Facial Ácido Hialurônico", "skincare-hidratacao", 99.9, null, 1],
      ["Base Líquida Matte 30ml", "maquiagem-rosto", 69.9, null, 1],
      ["Paleta de Sombras 12 cores", "maquiagem-olhos", 89.9, 59.9, 1],
      ["Batom Líquido Longa Duração", "maquiagem-labios", 39.9, null, 1],
      ["Perfume Floral Feminino 100ml", "perfumaria-feminino", 249.9, 199.9, 1],
      ["Perfume Amadeirado Masculino 100ml", "perfumaria-masculino", 229.9, null, 1],
      ["Secador Profissional 2200W", "equipamentos-secadores", 499.9, 399.9, 2],
      ["Prancha Titânio 230°C", "equipamentos-pranchas", 389.9, null, 2],
      ["Modelador de Cachos Automático", "equipamentos-modeladores", 299.9, 249.9, 2],
      ["Escova Raquete Desembaraçante", "acessorios-escovas-e-pentes", 29.9, null, 2],
      ["Touca Térmica para Hidratação", "acessorios-toucas", 89.9, 79.9, 2],
      ["Óleo de Massagem Relaxante 200ml", "estetica-massagem", 49.9, null, 1],
      ["Creme Corporal Firmador 250g", "tratamentos-corporal", 74.9, 59.9, 1],
    ];
    for (const [i, [title, cat, price, disc, shopIdx]] of items.entries()) {
      await db.product.create({
        data: {
          title, slug: slug(title), shopId: shops[shopIdx].id, categoryId: bySlug(cat).id, brandId: brands[i % brands.length].id,
          price, priceDiscounted: disc, stock: 10 + i, sku: String(9000 + i), status: "ACTIVE",
          shortDescription: `${title} com qualidade profissional.`,
          description: `<p>${title}. Produto de exemplo do marketplace, substitua pelo cadastro real.</p><h3>Modo de uso</h3><p>Aplique conforme orientação do fabricante.</p>`,
          isSpecialOffer: disc !== null, featuredUntil: i % 3 === 0 ? new Date(Date.now() + 30 * 864e5) : null,
          weightG: 300, heightCm: 15, widthCm: 6, depthCm: 6, tags: [cat.split("-")[0]],
          variations: i < 3 ? { create: [{ label: "Tamanho", options: { create: [{ name: "300ml" }, { name: "1L" }] } }] } : undefined,
        },
      });
    }
  }

  console.log("Seed: conteúdo");
  const pages: [string, string, string][] = [
    ["Quem Somos", "quem-somos", "A Hair Brasil Shop é um marketplace B2B2C de cosméticos, estética e beleza que conecta marcas, distribuidores e profissionais a clientes de todo o Brasil."],
    ["Como Funciona", "como-funciona", "Lojistas se cadastram, passam pela aprovação do marketplace, cadastram produtos e recebem pelas vendas com split de pagamento. Clientes compram de várias lojas em um só carrinho."],
    ["Frete e Entregas", "frete-e-entregas", "Cada loja envia a partir do próprio centro de distribuição. O prazo e o valor aparecem no carrinho."],
    ["Troca e Devolução", "troca-e-devolucao", "Você pode solicitar troca ou devolução em até 7 dias após o recebimento."],
    ["Termos e Condições Gerais", "termos-e-condicoes", "Termos de uso do marketplace."],
    ["Termos e Condições Loja Parceira", "termos-e-condicoes-lojas-parceiras", "Termos para lojas parceiras."],
    ["Política de Privacidade", "politica-de-privacidade", "Como tratamos seus dados pessoais, de acordo com a LGPD."],
    ["Programa de Afiliados", "programa-afiliado", "Divulgue produtos do marketplace com seu link e ganhe comissão por venda."],
  ];
  for (const [title, s, content] of pages)
    await db.page.upsert({ where: { slug: s }, create: { title, slug: s, content: `<p>${content}</p>`, isDefault: true }, update: {} });

  if (!(await db.blogCategory.count())) {
    const cats = await Promise.all(
      ["Tendência", "Fashion", "Tecnologia"].map((name, i) => db.blogCategory.create({ data: { name, slug: slug(name), sortOrder: i } })),
    );
    const posts = [
      ["Produtos profissionais em casa: oportunidade para salões", 0],
      ["A diversidade da pele brasileira", 1],
      ["Empreendedorismo no nicho de cosméticos", 2],
    ] as const;
    for (const [title, c] of posts)
      await db.blogPost.create({
        data: { title, slug: slug(title), categoryId: cats[c].id, summary: `${title}: um resumo para o blog.`, content: `<p>Texto do artigo "${title}".</p>` },
      });
  }
  if (!(await db.slide.count()))
    await db.slide.createMany({
      data: [
        { title: "Beleza profissional para todo o Brasil", description: "Produtos de várias lojas em um só lugar", buttonText: "Ver produtos", link: "/produtos", imageUrl: "", sortOrder: 0 },
        { title: "Venda com a gente", description: "Abra sua loja no marketplace", buttonText: "Comece a vender", link: "/comece-a-vender", imageUrl: "", sortOrder: 1 },
      ],
    });
  if (!(await db.testimonial.count()))
    await db.testimonial.createMany({
      data: [
        { name: "Ana", title: "Cabeleireira", text: "Encontro tudo para o salão com entrega rápida." },
        { name: "Marcos", title: "Cliente", text: "Ótimos preços e atendimento." },
      ],
    });
  if (!(await db.professional.count()))
    await db.professional.createMany({ data: [{ name: "Studio Beleza" }, { name: "Academia de Estética" }, { name: "Salão Raiz" }] });

  await db.setting.upsert({ where: { key: "commissionRate" }, create: { key: "commissionRate", value: "10" }, update: {} });
  console.log(`Pronto. Admin: ${admin.email}`);
}

main().finally(() => db.$disconnect());
