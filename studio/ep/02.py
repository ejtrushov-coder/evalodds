from kit import *
def make():
    s=Show(2,'He wins 70 percent')
    A=s.page();B=s.page();C=s.page();Q=s.page()
    A.title('This guy','wins 70%');A.big(1,950,760,1350,-1,0,'happy');s.open(A)
    s.say([("This guy wins",None,'w'),("seventy percent of his trades.","70% of his trades",'g')]);s.t+=.15
    B.title('70%','win rate');B.small(['Simulated 50K eval. Makes $0.40 per $1 risked,','2 trades a day. 20,000 runs, shown per 100']);B.grid();B.card(100,-1)
    L=s.say([("So I sent a hundred of him",'So I sent 100 of him','w'),("through a prop firm.",'through a prop firm','k')]);s.shot(L.t0-.1,B)
    d=s.beat();s.drop=(d,d+3.5);B.run(5,d,d+2.4,beat=True);B.run(1,d+2.5,d+3.4)
    s.t=d+3.5;B.paid(s.t);s.say([("One got paid.",'1 got paid','r'),("One.",'','r')],gap=.4)
    C.title("Here's why");L=s.say([("When he wins,",None,'w'),("he makes forty dollars.",'he makes $40','g')]);s.shot(L.t0-.2,C)
    for k in range(7):C.slip(['wins $40'],110+k*20,330+k*44,760,340,L.at(0)+.11*k,BILL,INK,[230],-3+k*1.2,3+k,border=True,g=.4)
    L=s.say([("When he loses,",None,'w'),("he loses a hundred.",'he loses $100','r')],gap=.25)
    for k in range(3):C.slip(['loses $100'],110+k*34,1130+k*80,800,390,L.at(1)+.2*k,RED,WHITE,[240],4-k*3,20+k,g=.7);s.shake.append((L.at(1)+.2*k,.5))
    L=s.say([("Ten trades in,",'10 trades in','k'),("he's down twenty bucks.","he's down $20",'r')],gap=.3)
    C.hand('+$280',1190,480,270,L.at(0),TEAL);C.hand('-$300',1190,1230,270,L.at(0)+.35,RED);C.rule(1160,1650,1760,1640,L.at(1),14);C.print('-$20',1190,1650,330,L.at(1)+.1,RED)
    a=s.t;L=s.say([("Win rate is just a number.",'','w'),("The size of the win",'','w'),("is what gets you paid.",'','w')],gap=.3);s.shot(L.t0-.2,Q)
    Q.quote([('Win rate is',L.at(0)),('just a number.',L.at(0)+.45),('The size of',L.at(1)),('the win is what',L.at(1)+.45),('gets you paid.',L.at(2)+.15)],(3,'win',L.at(2)))
    s.breaks.append((a,s.t));Q.logo(s.t);s.t+=.3;s.shot(s.t-.3,Q,w=1960,fy=.62);s.say([("What's your win rate?","What's your win rate?",'g'),("Drop it below.",None,'w')]);s.finish();return s
