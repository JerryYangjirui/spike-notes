# SpikeNotes · IGCSE 词汇表数据格式约定

本文定义「背单词」功能的 txt 审核稿格式与 JSON 数据格式。
内容专家按此格式输出；前端按此 JSON 渲染。

## 1. TXT 审核稿格式（每词条 4 行，词条间空一行）

```
1. natural number
   中文：自然数（1, 2, 3, …）
   释义：A positive integer used for counting (1, 2, 3, ...).
   例句：Natural numbers include 1, 2 and 3.
```

规则：
- 行 1：`序号. 英文术语`（序号为该学科词表内自增编号）
- 行 2：`   中文：` + 简洁中文释义（必填，含通俗解释/括号补充）
- 行 3：`   释义：` + 英文简短定义（必填，5–20 词，Cambridge 风格）
- 行 4：`   例句：` + 英文例句（可选，若有则写；没有可省）
- 词条间空一行

## 2. JSON 数据格式（前端消费，由脚本从 txt 生成）

```json
{
  "meta": { "generated": "2026-08-19", "source": "Cambridge IGCSE Core & Extended 4th ed. 考纲词汇" },
  "math": [
    { "en": "natural number", "cn": "自然数（1, 2, 3, …）", "def": "A positive integer used for counting.", "example": "Natural numbers include 1, 2 and 3." }
  ],
  "physics": [ ... ],
  "chem": [ ... ]
}
```

字段：en=英文术语 / cn=中文释义 / def=英文定义 / example=英文例句（可空字符串）。

## 3. 主题对照清单（专家补全时对照）

### 数学（Math 0580）— 考纲主题
1. Number（natural/whole/integer/rational/irrational/prime/real, HCF, LCM, standard form, surds, indices, percentage, ratio, proportion, exchange rate）
2. Algebra（algebraic expression, expand, factorise, quadratic, simultaneous, inequality, sequence, nth term, function, graph of linear/quadratic/cubic/reciprocal/exponential）
3. Geometry（angle, parallel, polygon, triangle congruence/similarity, circle theorems, bearings, scale drawing, symmetry, locus, construction）
4. Trigonometry（Pythagoras, sine, cosine, tangent, sin rule, cos rule, angle of elevation/depression, 3D trig）
5. Mensuration（perimeter, area, volume, surface area, sector, arc, prism, cylinder, cone, sphere, pyramid, compound shape）
6. Vectors & Transformations（vector, column vector, magnitude, translation, reflection, rotation, enlargement, scale factor, combined transformation）
7. Probability（outcome, sample space, relative frequency, independent, mutually exclusive, tree diagram, conditional, expectation）
8. Statistics（mean, median, mode, range, quartile, interquartile range, histogram, frequency polygon, cumulative frequency, box plot, scatter, correlation, stem-and-leaf, pictogram）

### 物理（Phys 0625）— 考纲主题
1. Motion（distance, displacement, speed, velocity, acceleration, distance-time, speed-time, free fall, terminal velocity, momentum）
2. Forces（force, mass, weight, density, pressure, moment, lever, centre of mass, stability, friction, drag, buoyancy, upthrust, Hooke's law, elastic, work, energy, power, efficiency, kinetic energy, potential energy）
3. Energy（energy transfer, conservation, renewable, non-renewable, Sankey diagram, heat, conduction, convection, radiation, specific heat capacity, latent heat）
4. Waves（transverse, longitudinal, amplitude, wavelength, frequency, period, wave speed, reflection, refraction, diffraction, total internal reflection, lens, dispersion, sound, pitch, loudness, ultrasound, electromagnetic spectrum, visible light）
5. Electricity & Magnetism（circuit, current, voltage, resistance, series, parallel, Ohm's law, power, energy, fuse, safety, magnet, magnetic field, solenoid, electromagnet, motor, generator, transformer, induction, AC/DC）
6. Nuclear（radioactivity, alpha, beta, gamma, half-life, fission, fusion, background radiation, uses, safety）

### 化学（Chem 0620）— 考纲主题
1. States & Particle theory（solid, liquid, gas, melting, boiling, evaporation, condensation, sublimation, diffusion, Brownian motion, kinetic theory）
2. Atomic structure & Periodic table（atom, proton, neutron, electron, nucleus, isotope, atomic number, mass number, electron shell, valence electron, ion, group, period, metal, non-metal）
3. Bonding（ionic, covalent, metallic, giant lattice, intermolecular force, simple molecule, macromolecule, diamond, graphite, fullerene, alloy）
4. Stoichiometry（relative atomic mass, relative formula mass, mole, Avogadro constant, empirical formula, molecular formula, limiting reactant, concentration, gas volume, percentage yield）
5. Acids, Bases & Salts（acid, base, alkali, neutralisation, pH, indicator, salt, precipitate, soluble, insoluble, titration, acid rain）
6. Redox（oxidation, reduction, oxidising agent, reducing agent, electron transfer, reactivity series, displacement）
7. Electrolysis（electrolyte, electrode, anode, cathode, ion migration, molten, aqueous, electroplating, refining）
8. Rates & Equilibrium（rate of reaction, collision theory, catalyst, surface area, temperature, concentration, pressure, reversible, equilibrium, Le Chatelier's principle）
9. Energy changes（exothermic, endothermic, activation energy, bond breaking, bond forming, fuel, hydrogen fuel cell）
10. Organic（alkane, alkene, alcohol, carboxylic acid, ester, polymer, monomer, addition polymerisation, condensation, cracking, fermentation, hydrocarbon, homologous series, isomer, functional group, natural gas, petroleum, distillation, plastics）
11. Metals（reactivity series, extraction, blast furnace, corrosion, rusting, sacrificial protection, alloy）
12. Environmental（air pollutant, greenhouse effect, global warming, acid rain, water treatment, fertiliser, pollution）

## 4. 输出文件约定
- 内容专家输出：`SpikeNotes/knowledge/VOCAB_<subject>_terms.txt`（如 VOCAB_math_terms.txt）
- 前端数据：`SpikeNotes/web/src/data/vocab.json`（脚本从三个 txt 生成）
