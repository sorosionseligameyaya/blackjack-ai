"use strict";
const VALID = new Set(["A","2","3","4","5","6","7","8","9","10","J","Q","K"]);
function value(c){return c==="A"?11:["J","Q","K"].includes(c)?10:Number(c);}
function total(cards){let n=cards.reduce((s,c)=>s+value(c),0),a=cards.filter(c=>c==="A").length;while(n>21&&a>0){n-=10;a--;}return n;}
function createSplitHands(cards){
 if(!Array.isArray(cards)||cards.length!==2||cards.some(c=>!VALID.has(c))||value(cards[0])!==value(cards[1]))return{ok:false,error:"La séparation exige exactement deux cartes de même valeur."};
 return{ok:true,state:{originalCards:cards.slice(),splitAces:cards[0]==="A"&&cards[1]==="A",hands:[{cards:[cards[0]],locked:false},{cards:[cards[1]],locked:false}]}};
}
function addCardToSplitHand(state,index,card){
 if(!state||![0,1].includes(index)||!VALID.has(card))return{ok:false,error:"Carte ou main invalide."};
 const next=JSON.parse(JSON.stringify(state)),hand=next.hands[index];
 if(hand.locked)return{ok:false,error:"Cette main est déjà terminée."};
 if(next.splitAces&&hand.cards.length>=2)return{ok:false,error:"Après séparation des As, une seule carte supplémentaire est autorisée."};
 if(hand.cards.length>=12||total(hand.cards)>=21)return{ok:false,error:"Cette main ne peut plus recevoir de carte."};
 hand.cards.push(card);if(next.splitAces||total(hand.cards)>=21)hand.locked=true;
 return{ok:true,state:next,message:next.splitAces?"Carte reçue : cette main d’As est terminée.":hand.locked?"21 ou plus : cette main est terminée.":"Carte ajoutée à la main sélectionnée."};
}
function removeLastCard(state,index){
 if(!state||![0,1].includes(index)||state.hands[index].cards.length<=1)return{ok:false,error:"Aucune carte ajoutée à retirer."};
 const next=JSON.parse(JSON.stringify(state));next.hands[index].cards.pop();next.hands[index].locked=false;return{ok:true,state:next};
}
const SplitHands={createSplitHands,addCardToSplitHand,removeLastCard};
if(typeof module!=="undefined"&&module.exports)module.exports=SplitHands;
if(typeof window!=="undefined")window.SplitHands=SplitHands;
