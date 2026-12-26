"""Reconstruye ../index.html a partir de template.html, style.css, engine.js, app.js y ../data/ace_question_bank.json
Uso: cd src && python build.py"""
import os
H=os.path.dirname(os.path.abspath(__file__)); P=lambda *a: os.path.join(H,*a)
t=open(P('template.html'),encoding='utf-8').read()
bank=open(P('..','data','ace_question_bank.json'),encoding='utf-8').read().replace('</','<\\/')
for k,f in [('/*__CSS__*/','style.css'),('/*__ENGINE__*/','engine.js'),('/*__APP__*/','app.js')]: t=t.replace(k,open(P(f),encoding='utf-8').read())
t=t.replace('/*__BANK__*/',bank)
open(P('..','index.html'),'w',encoding='utf-8').write(t); print('index.html generado:',len(t),'caracteres')
