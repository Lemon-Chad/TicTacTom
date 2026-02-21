const sizeSlider = document.getElementById('size');
const inARow = document.getElementById('winrange');

const animationSwitch = document.getElementById('animated');
const aiSwitch = document.getElementById('ai');
let animDisabled = false;

const limit = function(){
    inARow.setAttribute("max", sizeSlider.value);
    inARow.value = Math.min(inARow.value, sizeSlider.value);
}

sizeSlider.addEventListener('input', limit); inARow.addEventListener('input', limit);
aiSwitch.addEventListener('input', () => {if (aiSwitch.checked) {animationSwitch.checked = false;}});
