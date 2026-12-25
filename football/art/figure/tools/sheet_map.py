# where the painted back and side views lie on the figure. The painter moved things a little, so every part is matched at landmarks:
# (which way he is turned, parts it may colour, [x on the clay from the middle], [x in the picture], [y on the clay], [y in the picture])
HEAD=('head','neck'); FEET=('footL','footR','toeL','toeR')
VIEWS=[(180,('head','neck','chest','spine','hips','legL','legR','shinL','shinR')+FEET,[-105,-89,89,105],[82,96,240,254],[29,224,236,461,591,704,757,817],[27,187,197,408,506,600,655,700]),
 (90,HEAD,[-100,96],[627,449],[29,229],[24,200]),(-90,HEAD,[-101,99],[449,627],[29,229],[24,200]),
 (90,FEET,[-64,85],[578,455],[753,817],[640,706]),(-90,FEET,[-85,64],[455,578],[753,817],[640,706])]
