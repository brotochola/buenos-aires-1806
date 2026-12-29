exec(open('/home/claude/gente/base.py').read())
from PIL import Image
S = D + 'skins/'; estudio()
def uno(k, macro, cara, piel, ceja, pelo, tinte=(1,1,1)):
    b, r = humano(macro, cara, piel); 
    if k == 0: print([ (x.name, round(x.value,2)) for x in b.data.shape_keys.key_blocks if x.value > .01][:14])
    prenda(b, 'high-poly', 'Eyes'); prenda(b, ceja, 'Eyebrows'); prenda(b, 'eyelashes02', 'Eyelashes'); prenda(b, pelo, 'Hair')
    h = r.data.bones['head'].head_local; foto(f'/tmp/c{k}.png', (h.x-.5, h.y-1.35, h.z+.12), (h.x, h.y-.02, h.z+.09), 95, (400, 470), 16)
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'ARMATURE') and o.name != 'piso': bpy.data.objects.remove(o)
def M(**k): d = dict(gender=1, age=.6, muscle=.6, weight=.45, proportions=.6, height=.5, race=dict(caucasian=.75, asian=.17, african=.08)); d.update(k); return d
cr = {'nose-hump-incr': .5, 'nose-scale-vert-incr': .2, 'head-rectangular': .5, 'chin-width-incr': .5, 'chin-prominent-incr': .3, '*-cheek-bones-incr': .4, '*-cheek-volume-decr': .5, '*-eye-bag-incr': .5, 'mouth-laugh-lines-in': .4, 'nose-width1-incr': .3, 'forehead-temple-decr': .3, 'mouth-lowerlip-volume-decr':.3, 'mouth-upperlip-volume-decr':.4, '*-eye-scale-decr':.25}
png = lambda n: [f for f in glob.glob(S + n + '/*.png') if 'norm' not in f.lower() and 'spec' not in f.lower()][0]
L = [(M(), cr, 'middleage_caucasian_male', 'eyebrow008', 'short02'), (M(age=.62), cr, 'jartur69_middleage_slavic_male_with_genitals_and_beard', 'eyebrow009', 'short04'), (M(age=.55, muscle=.7), cr, 'mindfront_aksel_skin', 'eyebrow010', 'cortu_short_messy_hair'),
     (M(age=.75), cr, 'old_caucasian_male', 'eyebrow011', 'culturalibre_hair_01'), (M(age=.6, race=dict(caucasian=.05, asian=.05, african=.9)), {'*-cheek-bones-incr': .3, 'mouth-laugh-lines-in': .4}, 'mindfront_skin_male_african_middleage', 'eyebrow012', 'afro01'),
     (M(age=.5, race=dict(caucasian=.35, asian=.6, african=.05)), {'nose-hump-incr': .4, '*-cheek-bones-incr': .5}, 'toigo_light_skin_male_bronze', 'eyebrow007', 'culturalibre_hair_02')]
im = Image.new('RGB', (1200, 940))
for k, (m, c, p, e, h) in enumerate(L):
    print(p, [os.path.basename(f) for f in glob.glob(S + p + '/*')]); uno(k, m, c, png(p), e, h); im.paste(Image.open(f'/tmp/c{k}.png').convert('RGB'), ((k % 3) * 400, (k // 3) * 470))
im.save('/tmp/caras.png')
