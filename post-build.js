var gulp = require('gulp');
var replace = require('gulp-string-replace');

gulp.task('add-production-time-to-manifest', function () {
  gulp.src(['./src/manifest.json'])
    .pipe(replace(new RegExp('{{ BuildTime }}', 'g'), new Date().getTime()))
    .pipe(gulp.dest('./www'));
});

gulp.start('add-production-time-to-manifest');

//var htmlmin = require('gulp-htmlmin');

/*fs.createReadStream('./src/browserconfig.xml').pipe(fs.createWriteStream('./www/browserconfig.xml'));
fs.createReadStream('./src/main.handlebars').pipe(fs.createWriteStream('./www/main.handlebars'));
fs.createReadStream('./src/index.html').pipe(fs.createWriteStream('./www/index.html'));
fs.createReadStream('./src/single-page-app.html').pipe(fs.createWriteStream('./www/single-page-app.html'));

fs.readdirSync("./www/build/").forEach(buildFile => {
  if (buildFile.substring(0, 'vendor'.length) === 'vendor') {
    fs.readFile("./www/build/" + buildFile, 'utf8', function (err, data) {
      if (err) {
        return console.log(err);
      }
      var result = data.replace(/\/*# sourceMappingURL=swiper.component.css.map *\//g, '');

      fs.writeFile("./www/build/" + buildFile, result, 'utf8', function (err) {
        if (err) return console.log(err);
      });
    });
  }
});

gulp.task('minify', function () {
  return gulp.src('www/*.html')
    .pipe(htmlmin({
      collapseWhitespace: true,
      collapseInlineTagWhitespace: true,
      decodeEntities: true,
      minifyCSS: true,
      minifyJS: true,
      removeAttributeQuotes: true,
      removeComments: true,
      removeEmptyAttributes: true,
      removeOptionalTags: true,
      removeRedundantAttributes: true,
      removeScriptTypeAttributes: true,
      removeStyleLinkAttributes: true,
      useShortDoctype: true
    }))
    .pipe(gulp.dest('www'));
});
gulp.start('minify');
*/
