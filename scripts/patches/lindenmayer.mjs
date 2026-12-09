export default {
  adapt: 'area',
  patches: [
    // no DOM inputs in Node: use the inputs' default values (rule r1, 5 generations, 200, 0.4, 10, 0.5)
    [
      `    rules = [{ in: axiom, out: r_input.value() }];
    number_of_gens = p.constrain(g_slider.value(), 1, 6);
    extension = p.constrain(e_slider.value(), 100, 500);
    extension_chaos = p.constrain(ec_slider.value(), 0, 1);
    angle = p.PI / p.constrain(a_slider.value(), 5, 20);
    angle_chaos = p.constrain(ac_slider.value(), 0, 1);`,
      `    rules = [{ in: axiom, out: r1 }];
    number_of_gens = 5;
    extension = 200;
    extension_chaos = 0.4;
    angle = p.PI / 10;
    angle_chaos = 0.5;`,
    ],
    // adapt: the plant is scaled with the short side, still rooted at the bottom centre (no-op at 700 x 700)
    ['    p.translate(p.width / 2, p.height);', '    p.translate(p.width / 2, p.height);\n    if (p.width !== 700 || p.height !== 700) p.scale(Math.min(p.width, p.height) / 700);'],
  ],
};
