let trafficData={North:0,East:0,South:0,West:0}

let timerInterval=null
let emergencyMode=false
let trafficChart=null
let autoSimInterval=null
let countdownActive=false

let model=null


async function loadAI(){

model=await cocoSsd.load()

console.log("AI Model Loaded")

}

window.addEventListener("load",()=>{

initChart()
loadAI()

})


function initChart(){

const ctx=document.getElementById("trafficChart")

trafficChart=new Chart(ctx,{

type:'bar',

data:{
labels:Object.keys(trafficData),
datasets:[{
label:'Vehicle Count',
data:Object.values(trafficData),
backgroundColor:['#2563eb','#10b981','#f59e0b','#ef4444']
}]
}

})

}


function toggleDarkMode(){

document.body.classList.toggle("dark")

}


function loadImage(event,id){

const img=document.getElementById(id)

img.src=URL.createObjectURL(event.target.files[0])

}


async function detectVehicles(img){

if(!model) return 0

const predictions=await model.detect(img)

let count=0

predictions.forEach(p=>{

if(
p.class==="car"||
p.class==="bus"||
p.class==="truck"||
p.class==="motorcycle"
){
count++
}

})

return count

}


function getTimeLimits(){

const place=document.getElementById("placeType").value
const weather=document.getElementById("weatherType").value

let limits

if(place==="village") limits={min:5,max:20}
if(place==="city") limits={min:10,max:40}
if(place==="highway") limits={min:15,max:60}

if(weather==="rain") limits.max+=10
if(weather==="fog") limits.max+=15
if(weather==="night") limits.min+=5

return limits

}


async function analyzeTraffic(){

if(emergencyMode||countdownActive) return

trafficData.North=await detectVehicles(document.getElementById("northImg"))
trafficData.East=await detectVehicles(document.getElementById("eastImg"))
trafficData.South=await detectVehicles(document.getElementById("southImg"))
trafficData.West=await detectVehicles(document.getElementById("westImg"))

updateChart()

checkAccidentRisk()

const maxRoad=Object.keys(trafficData).reduce((a,b)=>
trafficData[a]>trafficData[b]?a:b)

activateSignal(maxRoad)

}


function activateSignal(direction){

clearInterval(timerInterval)

countdownActive=true

document.querySelectorAll(".signal").forEach(s=>{
s.classList.remove("green","yellow")
s.classList.add("red")
})

const signal=document.querySelector(`.${direction.toLowerCase()}Signal`)

document.getElementById("result").innerText=direction

signal.classList.remove("red")
signal.classList.add("yellow")

setTimeout(()=>{

signal.classList.remove("yellow")
signal.classList.add("green")

let limits=getTimeLimits()

let total=Object.values(trafficData).reduce((a,b)=>a+b)

let vehicleCount=trafficData[direction]

let greenTime=limits.min

if(total>0){

let ratio=vehicleCount/total

greenTime+=Math.round(ratio*(limits.max-limits.min))

}

startCountdown(greenTime)

},1000)

}


function startCountdown(time){

document.getElementById("status").innerText="Signal Active"

timerInterval=setInterval(()=>{

document.getElementById("timer").innerText=time

time--

if(time<0){

clearInterval(timerInterval)

countdownActive=false

setTimeout(analyzeTraffic,2000)

}

},1000)

}


function updateChart(){

trafficChart.data.datasets[0].data=Object.values(trafficData)

trafficChart.update()

}


function toggleAutoSim(box){

if(box.checked){

autoSimInterval=setInterval(()=>{

analyzeTraffic()

},5000)

}

else{

clearInterval(autoSimInterval)

}

}


function activateEmergency(){

const dir=document.getElementById("emergencyDir").value

emergencyMode=true

clearInterval(timerInterval)

document.querySelectorAll(".signal").forEach(s=>{
s.classList.remove("green","yellow")
s.classList.add("red")
})

const signal=document.querySelector(`.${dir.toLowerCase()}Signal`)

signal.classList.remove("red")
signal.classList.add("green")

document.getElementById("status").innerText="🚑 Emergency Mode"
document.getElementById("result").innerText=dir+" Emergency"

startEmergencyCountdown(10)

}


function startEmergencyCountdown(time){

timerInterval=setInterval(()=>{

document.getElementById("timer").innerText=time

time--

if(time<0){

clearInterval(timerInterval)

emergencyMode=false

document.getElementById("status").innerText="Emergency Cleared"

analyzeTraffic()

}

},1000)

}


function checkAccidentRisk(){

let values=Object.values(trafficData)

let max=Math.max(...values)
let min=Math.min(...values)

if(max>20 && min<2){

document.getElementById("accidentRisk").innerText="High ⚠"

document.getElementById("aiSuggestion").innerText=
"Traffic imbalance detected. Reduce speed and extend signal."

}

else if(max>10){

document.getElementById("accidentRisk").innerText="Medium"

document.getElementById("aiSuggestion").innerText=
"Heavy traffic. Increase green time."

}

else{

document.getElementById("accidentRisk").innerText="Low"

document.getElementById("aiSuggestion").innerText="Normal traffic flow"

}

}