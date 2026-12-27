from kit import *
def make():
    s,A,B,Q=E(8,'100 traders with no edge',3)
    A.title('100 traders','zero edge');A.big(4,640,700,1300,-1,0,'happy')
    for k,(x,y,c) in enumerate(((1010,1010,'$'),(1180,820,'$'),(1380,760,'$'),(1580,840,'$'),(1720,1030,'$'))):A.token(c,x,y,-1 if k==0 else .35+.12*k,86,TEAL)
    s.open(A);L=s.say([("A hundred traders with no edge.",'100 traders, no edge','w'),("Basically a coin flip.",'basically a coin flip','k')]);A.slip(['HEADS?'],1120,1340,620,300,L.at(1)+.2,GOLD,INK,[230],-6,3)
    s.say([("They all buy an eval.",'They all buy an eval','r')])
    B.title('Follow','the money',size=230);B.small(['Simulated LucidFlex 50K, $115 each, wins 50% at 1 to 1,','2 trades a day, 90 trading days, 20,000 runs per 100'],100,520);B.rule(90,2090,1810,2090);B.print('they pay',330,2100,120,snd=None);B.print('they get',1230,2100,120,snd=None)
    d=s.beat();s.shot(d-.55,B);s.drop=(d,d+4);B.pile('$115',160,1830,680,240,38,d,d+1.95,RED,24,[190]);B.pile('$549',1050,1830,680,240,27,d+2,d+3.9,BILL,24,[190],4,border=True)
    s.t=d+.15;s.say([("Eleven thousand five hundred goes in.",'$11,500 goes in','r')]);B.hand('$11,500',240,660,190,d+1.9,RED);s.t=max(s.t,d+2.1);s.say([("This is what comes back.",'this comes back','w')]);s.t=max(s.t,d+4);s.hits.append(s.t);B.hand('$8,874',1160,935,190,s.t,TEAL)
    s.say([("Eighty nine hundred.",'about $8,900','g')],gap=.4)
    return s.close(Q,["With no edge,","you're not a trader.","You're the customer."],[('With no edge,',0,0),("you're not",1,0),('a trader.',1,.4),("You're the",2,0),('customer.',2,.35)],(4,'customer'),[("Trader or customer?",'Trader or customer?','g')])
