var fs = require('fs');

fs.createReadStream('./misc/patch/http-server.js').pipe(fs.createWriteStream('./node_modules/@ionic/app-scripts/dist/dev-server/http-server.js'));
//fs.createReadStream('./misc/patch/swiper.component.css').pipe(fs.createWriteStream('./node_modules/ngx-swiper-wrapper/dist/lib/swiper.component.css'));
//fs.createReadStream('./misc/patch/swiper.component.js').pipe(fs.createWriteStream('./node_modules/ngx-swiper-wrapper/dist/lib/swiper.component.js'));
