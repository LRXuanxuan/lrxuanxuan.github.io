/* Pantone Color of the Year, 2000–2027.
   Names and Pantone textile codes follow the supplied reference chart.
   Screen swatches are approximate sRGB samples from that image, not print standards.
   The 2027 selection (14-4812 Aqua Splash) was also checked against Pantone's
   official announcement: https://www.pantone.com/color-of-the-year/2027
*/
(function (root) {
  'use strict';
  const records = [
    [2027, '14-4812', 'Aqua Splash', '#9ee2e8'],
    [2026, '11-4201', 'Cloud Dancer', '#f2f3ee'],
    [2025, '17-1230', 'Mocha Mousse', '#b19085'],
    [2024, '13-1023', 'Peach Fuzz', '#f0cbb1'],
    [2023, '18-1750', 'Viva Magenta', '#a93f4d'],
    [2022, '17-3938', 'Very Peri', '#6a68aa'],
    [2021, '13-0647', 'Illuminating', '#f6df51'],
    [2021, '17-5104', 'Ultimate Gray', '#929699'],
    [2020, '19-4052', 'Classic Blue', '#164d84'],
    [2019, '16-1546', 'Living Coral', '#fe7062'],
    [2018, '18-3838', 'Ultra Violet', '#5e4b8d'],
    [2017, '15-0343', 'Greenery', '#88b14b'],
    [2016, '13-1520', 'Rose Quartz', '#f8cbc8'],
    [2016, '15-3919', 'Serenity', '#91aad3'],
    [2015, '18-1438', 'Marsala', '#984d52'],
    [2014, '18-3224', 'Radiant Orchid', '#ab6099'],
    [2013, '17-5641', 'Emerald', '#009474'],
    [2012, '17-1463', 'Tangerine Tango', '#df4126'],
    [2011, '18-2120', 'Honeysuckle', '#db5071'],
    [2010, '15-5519', 'Turquoise', '#43b4ae'],
    [2009, '14-0848', 'Mimosa', '#eebe58'],
    [2008, '18-3943', 'Blue Iris', '#5b5a9c'],
    [2007, '19-1557', 'Chili Pepper', '#9e1831'],
    [2006, '13-1106', 'Sand Dollar', '#dfcfc0'],
    [2005, '15-5217', 'Blue Turquoise', '#57afb1'],
    [2004, '17-1456', 'Tigerlily', '#e3573c'],
    [2003, '14-4811', 'Aqua Sky', '#9bcacf'],
    [2002, '19-1664', 'True Red', '#c24553'],
    [2001, '17-2031', 'Fuchsia Rose', '#cc6787'],
    [2000, '15-4020', 'Cerulean Blue', '#adbd d7'.replace(' ', '')]
  ];
  const swatches = records.map(([year, pantoneCode, name, hex]) => ({
    code: String(year),
    name,
    officialName: name,
    pantoneCode,
    year,
    hex
  }));
  const groups = [
    { name: '2020–2027', swatches: swatches.filter(color => color.year >= 2020) },
    { name: '2010–2019', swatches: swatches.filter(color => color.year >= 2010 && color.year <= 2019) },
    { name: '2000–2009', swatches: swatches.filter(color => color.year >= 2000 && color.year <= 2009) }
  ];
  root.DrawingPalettes.push({
    id: 'pantone-color-of-the-year',
    name: 'Pantone 年度代表色 · 2000–2027 · 30 色',
    category: 'Pantone 年度代表色',
    columns: 4,
    matchMethod: 'color',
    description: '2000–2027 年 Pantone 年度代表色。年份、Pantone 色号与英文名称均保留；屏幕近似色依据参考图色块采样，不等同印刷色标准。',
    groups,
    swatches,
    source: 'https://www.pantone.com/color-of-the-year/2027',
    sourceLabel: 'Pantone 官方 2027 页面',
    colors: swatches.map(color => color.hex)
  });
})(window);
