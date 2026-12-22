(function () {
			var root = document.documentElement;
			root.classList.add('ttc-anim');
			setTimeout(function () {
				if (!root.getAttribute('data-ttc-anim')) {
					root.classList.remove('ttc-anim');
				}
			}, 2500);
		}());
		window.ttcHero3D = {
			vendor: "./assets/js/vendor/",
			models: "./assets/models/",
			v: "",
			module: "./assets/js/hero-scene.js",
			rangeModule: "./assets/js/range-scene.js",
			jarLive: "./assets/js/jar-live.js",
			addToCart: "",
			cartUrl: "#shop"
		};
